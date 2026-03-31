import { prisma } from '../../config/database';
import { CreateEmissionInput, UpdateEmissionInput } from './emissions.schema';
import { NotFoundError, BadRequestError } from '../../utils/errors';
import { journalService } from '../journal/journal.service';

// Выбираем только id и name из emission_types — совместимость с БД без колонки code
const typeSelect = { id: true, name: true } as const;

export const emissionsService = {
  async findAll(emitentId?: number) {
    const where = emitentId ? { emitentId } : undefined;

    return prisma.emission.findMany({
      where,
      include: {
        type: { select: typeSelect },
        emitent: {
          select: {
            id: true,
            fullName: true,
            shortName: true,
          },
        },
      },
      orderBy: { regNumber: 'asc' },
    });
  },

  async findById(id: number) {
    const emission = await prisma.emission.findUnique({
      where: { id },
      include: {
        type: { select: typeSelect },
        emitent: true,
      },
    });

    if (!emission) {
      throw new NotFoundError('Эмиссия не найдена');
    }

    return emission;
  },

  async create(data: CreateEmissionInput, createdById?: number) {
    // Проверить существование эмитента
    await prisma.emitent.findUniqueOrThrow({
      where: { id: data.emitentId },
      select: { id: true },
    });

    // Проверить существование типа (select только id — не читаем code)
    await prisma.emissionType.findUniqueOrThrow({
      where: { id: data.typeId },
      select: { id: true },
    });

    return prisma.$transaction(async (tx) => {
      const emission = await tx.emission.create({
        data: {
          regNumber: data.regNumber,
          releaseDate: data.releaseDate ? new Date(data.releaseDate) : null,
          nominal: data.nominal,
          startCount: data.startCount,
          count: data.startCount,
          typeId: data.typeId,
          emitentId: data.emitentId,
          createdById: createdById ?? null,
        },
        include: {
          type: { select: typeSelect },
          emitent: true,
        },
      });

      // Создать эмиссионный счет эмитента
      const txAny = tx as any;
      if (txAny.emitentAccount) {
        await txAny.emitentAccount.create({
          data: {
            emitentId: emission.emitentId,
            emissionId: emission.id,
            accountType: 'EMISSION',
            quantity: emission.startCount,
          },
        });
      }

      await journalService.logEmissionCreated(emission.emitentId, emission, tx, createdById);

      return emission;
    });
  },

  async update(id: number, data: UpdateEmissionInput, createdById?: number) {
    const emission = await this.findById(id);

    const updateData: any = {
      ...data,
      releaseDate: data.releaseDate ? new Date(data.releaseDate) : undefined,
    };

    if (data.startCount !== undefined) {
      const distributed = emission.startCount - emission.count;
      if (data.startCount < distributed) {
        throw new BadRequestError(
          `Нельзя установить начальное количество меньше чем уже распределено (${distributed})`
        );
      }
      updateData.count = data.startCount - distributed;
    }

    return prisma.$transaction(async (tx) => {
      const oldEmission = await tx.emission.findUniqueOrThrow({
        where: { id },
        include: {
          type: { select: typeSelect },
          emitent: true,
        },
      });

      const updatedEmission = await tx.emission.update({
        where: { id },
        data: updateData,
        include: {
          type: { select: typeSelect },
          emitent: true,
        },
      });

      await journalService.logEmissionUpdated(oldEmission.emitentId, oldEmission, updatedEmission, tx, createdById);

      return updatedEmission;
    });
  },

  async getTypes() {
    // Только id и name — совместимость с БД без колонки code (emission_types)
    const rows = await prisma.$queryRaw<{ id: number; name: string }[]>`
      SELECT id, name FROM emission_types ORDER BY name ASC
    `;
    return rows.map((r) => ({ id: r.id, name: r.name, code: null as string | null }));
  },

  async deductQuantity(emissionId: number, quantity: number) {
    const emission = await this.findById(emissionId);

    if (emission.count < quantity) {
      throw new BadRequestError(
        `Недостаточно эмиссий: доступно ${emission.count}, требуется ${quantity}`
      );
    }

    return prisma.emission.update({
      where: { id: emissionId },
      data: { count: { decrement: quantity } },
    });
  },
};
