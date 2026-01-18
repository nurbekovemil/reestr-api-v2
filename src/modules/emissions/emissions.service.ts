import { prisma } from '../../config/database';
import { CreateEmissionInput, UpdateEmissionInput } from './emissions.schema';
import { NotFoundError, BadRequestError } from '../../utils/errors';

export const emissionsService = {
  async findAll(emitentId?: number) {
    return prisma.emission.findMany({
      where: emitentId ? { emitentId } : undefined,
      include: {
        type: true,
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
        type: true,
        emitent: true,
      },
    });

    if (!emission) {
      throw new NotFoundError('Эмиссия не найдена');
    }

    return emission;
  },

  async create(data: CreateEmissionInput) {
    // Проверить существование эмитента и типа
    await prisma.emitent.findUniqueOrThrow({
      where: { id: data.emitentId },
    });

    await prisma.emissionType.findUniqueOrThrow({
      where: { id: data.typeId },
    });

    return prisma.emission.create({
      data: {
        regNumber: data.regNumber,
        releaseDate: data.releaseDate ? new Date(data.releaseDate) : null,
        nominal: data.nominal,
        startCount: data.startCount,
        count: data.startCount, // Остаток равен начальному количеству
        typeId: data.typeId,
        emitentId: data.emitentId,
      },
      include: {
        type: true,
        emitent: true,
      },
    });
  },

  async update(id: number, data: UpdateEmissionInput) {
    const emission = await this.findById(id);

    const updateData: any = {
      ...data,
      releaseDate: data.releaseDate ? new Date(data.releaseDate) : undefined,
    };

    // Если обновляется startCount, нельзя сделать его меньше чем уже распределено
    if (data.startCount !== undefined) {
      const distributed = emission.startCount - emission.count;
      if (data.startCount < distributed) {
        throw new BadRequestError(
          `Нельзя установить начальное количество меньше чем уже распределено (${distributed})`
        );
      }
      // Обновить остаток пропорционально
      updateData.count = data.startCount - distributed;
    }

    return prisma.emission.update({
      where: { id },
      data: updateData,
      include: {
        type: true,
        emitent: true,
      },
    });
  },

  async delete(id: number) {
    const emission = await this.findById(id);

    // Проверить наличие ценных бумаг
    const hasSecurities = await prisma.security.count({
      where: { emissionId: id },
    });

    if (hasSecurities > 0) {
      throw new BadRequestError('Нельзя удалить эмиссию с ценными бумагами');
    }

    return prisma.emission.delete({
      where: { id },
    });
  },

  async getTypes() {
    return prisma.emissionType.findMany({
      orderBy: { name: 'asc' },
    });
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