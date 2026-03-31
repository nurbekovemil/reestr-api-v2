import { prisma } from '../../config/database';
import { CreateHolderInput, UpdateHolderInput } from './holders.schema';
import { NotFoundError, BadRequestError } from '../../utils/errors';
import { journalService } from '../journal/journal.service';
import { calculateBalance } from '../../utils/balance';

// Выбираем только id и name из holder_statuses — совместимость с БД без колонки code
const statusSelect = { id: true, name: true } as const;
// Выбираем только id и name из emission_types — совместимость с БД без колонки code
const emissionTypeSelect = { id: true, name: true } as const;

const holderInclude = {
  type: true,
  status: { select: statusSelect },
  district: true,
} as const;

export const holdersService = {
  async findAll(query?: { holderRole?: string; isNominalHolder?: string; isManager?: string }) {
    const where: any = {};

    if (query?.holderRole) where.holderRole = query.holderRole;
    if (query?.isNominalHolder === 'true') where.isNominalHolder = true;
    if (query?.isManager === 'true') where.isManager = true;

    return prisma.holder.findMany({
      where,
      include: holderInclude,
      orderBy: { name: 'asc' },
    });
  },

  async findById(id: number) {
    const holder = await prisma.holder.findUnique({
      where: { id },
      include: holderInclude,
    });

    if (!holder) throw new NotFoundError('Держатель не найден');

    return holder;
  },

  async create(data: CreateHolderInput, createdById?: number) {
    // Уникальность по ИНН
    const innNormalized = data.inn?.trim() || null;
    if (innNormalized) {
      const existing = await prisma.holder.findFirst({
        where: { inn: innNormalized },
        select: { id: true },
      });
      if (existing) {
        throw new BadRequestError(`Держатель с ИНН ${innNormalized} уже существует (ID: ${existing.id})`);
      }
    }

    // Проверить существование связанных сущностей (select: { id } — не читаем code)
    await prisma.holderType.findUniqueOrThrow({
      where: { id: data.typeId },
      select: { id: true },
    });

    if (data.statusId) {
      const count = await prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*) as count FROM holder_statuses WHERE id = ${data.statusId}
      `;
      if (!count[0] || count[0].count === BigInt(0)) {
        throw new BadRequestError(`Статус держателя с ID ${data.statusId} не найден`);
      }
    }

    if (data.districtId) {
      await prisma.holderDistrict.findUniqueOrThrow({
        where: { id: data.districtId },
        select: { id: true },
      });
    }

    if (data.depositoryId) {
      await prisma.holder.findUniqueOrThrow({
        where: { id: data.depositoryId },
        select: { id: true },
      });
    }

    // Определить holderRole на основе флагов
    let holderRole: 'OWNER' | 'NOMINAL' | 'MANAGER' | 'PLEDGEE' = 'OWNER';
    if (data.holderRole) {
      holderRole = data.holderRole;
    } else if (data.isNominalHolder) {
      holderRole = 'NOMINAL';
    } else if (data.isManager) {
      holderRole = 'MANAGER';
    }

    return prisma.$transaction(async (tx) => {
      const holder = await tx.holder.create({
        data: {
          name: data.name,
          actualAddress: data.actualAddress,
          legalAddress: data.legalAddress,
          phoneNumber: data.phoneNumber,
          email: data.email || null,
          passportType: data.passportType,
          passportNumber: data.passportNumber,
          passportAgency: data.passportAgency,
          inn: innNormalized,
          typeId: data.typeId,
          statusId: data.statusId || null,
          districtId: data.districtId || null,
          holderRole: holderRole as any,
          isNominalHolder: data.isNominalHolder ?? false,
          isManager: data.isManager ?? false,
          depositoryId: data.depositoryId || null,
          createdById: createdById ?? null,
        },
        include: holderInclude,
      });
      return holder;
    });
  },

  async update(id: number, data: UpdateHolderInput, createdById?: number) {
    await this.findById(id);

    // Уникальность по ИНН при смене
    if (data.inn !== undefined) {
      const innNormalized = data.inn?.trim() || null;
      if (innNormalized) {
        const existing = await prisma.holder.findFirst({
          where: { inn: innNormalized, id: { not: id } },
          select: { id: true },
        });
        if (existing) {
          throw new BadRequestError(`Держатель с ИНН ${innNormalized} уже существует (ID: ${existing.id})`);
        }
      }
    }

    if (data.typeId) {
      await prisma.holderType.findUniqueOrThrow({
        where: { id: data.typeId },
        select: { id: true },
      });
    }

    if (data.statusId) {
      const count = await prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*) as count FROM holder_statuses WHERE id = ${data.statusId}
      `;
      if (!count[0] || count[0].count === BigInt(0)) {
        throw new BadRequestError(`Статус держателя с ID ${data.statusId} не найден`);
      }
    }

    if (data.districtId) {
      await prisma.holderDistrict.findUniqueOrThrow({
        where: { id: data.districtId },
        select: { id: true },
      });
    }

    if (data.depositoryId) {
      await prisma.holder.findUniqueOrThrow({
        where: { id: data.depositoryId },
        select: { id: true },
      });
    }

    let holderRole: 'OWNER' | 'NOMINAL' | 'MANAGER' | 'PLEDGEE' | undefined;
    if (data.holderRole) {
      holderRole = data.holderRole;
    } else if (data.isNominalHolder) {
      holderRole = 'NOMINAL';
    } else if (data.isManager) {
      holderRole = 'MANAGER';
    }

    const updateData: any = { ...data };

    if (data.inn !== undefined) updateData.inn = data.inn?.trim() || null;
    if (data.email !== undefined) updateData.email = data.email === '' ? null : data.email;
    if (holderRole !== undefined) updateData.holderRole = holderRole as any;

    return prisma.$transaction(async (tx) => {
      const oldHolder = await tx.holder.findUniqueOrThrow({
        where: { id },
        include: holderInclude,
      });

      const updatedHolder = await tx.holder.update({
        where: { id },
        data: updateData,
        include: holderInclude,
      });

      const securities = await tx.security.findMany({
        where: { holderId: id },
        select: { emitentId: true },
        distinct: ['emitentId'],
      });

      for (const { emitentId } of securities) {
        await journalService.logHolderUpdated(emitentId, oldHolder, updatedHolder, tx, createdById);
      }

      return updatedHolder;
    });
  },

  async getSecurities(holderId: number, filters?: { startDate?: Date; endDate?: Date }) {
    await this.findById(holderId);

    return prisma.security.findMany({
      where: {
        holderId,
        ...(filters?.startDate &&
          filters?.endDate && {
            purchasedDate: { gte: filters.startDate, lte: filters.endDate },
          }),
      },
      include: {
        emission: {
          include: { type: { select: emissionTypeSelect } },
        },
        emitent: { select: { id: true, fullName: true } },
        block: true,
        pledgesOut: true,
      },
    });
  },

  async getBalance(holderId: number, options?: { emitentId?: number }) {
    await this.findById(holderId);

    const securities = await prisma.security.findMany({
      where: {
        holderId,
        ...(options?.emitentId && { emitentId: options.emitentId }),
      },
      include: {
        emission: {
          include: { type: { select: emissionTypeSelect } },
        },
        emitent: { select: { id: true, fullName: true, shortName: true } },
        block: true,
        pledgesOut: true,
      },
    });

    const positions = securities.map((s) => {
      const blocked = s.block?.quantity ?? 0;
      const pledged = s.pledgesOut.reduce((sum, p) => sum + p.pledgedQuantity, 0);
      const balance = calculateBalance(s.quantity, blocked, pledged);
      return {
        securityId: s.id,
        emitent: s.emitent,
        emission: s.emission,
        quantity: s.quantity,
        balance: {
          total: balance.total,
          blocked: balance.blocked,
          pledged: balance.pledged,
          available: balance.available,
        },
      };
    });

    const totalQuantity = positions.reduce((sum, p) => sum + p.quantity, 0);
    const totalAvailable = positions.reduce((sum, p) => sum + p.balance.available, 0);
    const totalBlocked = positions.reduce((sum, p) => sum + p.balance.blocked, 0);
    const totalPledged = positions.reduce((sum, p) => sum + p.balance.pledged, 0);

    return {
      holderId,
      positions,
      summary: { totalQuantity, totalBlocked, totalPledged, totalAvailable },
    };
  },

  // === Справочники ===

  async getTypes() {
    return prisma.holderType.findMany({ orderBy: { name: 'asc' } });
  },

  async createType(name: string) {
    return prisma.holderType.create({ data: { name } });
  },

  async updateType(id: number, name: string) {
    await prisma.holderType.findUniqueOrThrow({ where: { id }, select: { id: true } });
    return prisma.holderType.update({ where: { id }, data: { name } });
  },

  async getStatuses() {
    // Только id и name — совместимость с БД без колонки code (holder_statuses)
    const rows = await prisma.$queryRaw<{ id: number; name: string }[]>`
      SELECT id, name FROM holder_statuses ORDER BY name ASC
    `;
    return rows.map((r) => ({ id: r.id, name: r.name, code: null as string | null }));
  },

  async createStatus(name: string) {
    await prisma.$executeRaw`INSERT INTO holder_statuses (name) VALUES (${name})`;
    const rows = await prisma.$queryRaw<{ id: number; name: string }[]>`
      SELECT id, name FROM holder_statuses WHERE name = ${name} ORDER BY id DESC LIMIT 1
    `;
    return { id: rows[0].id, name: rows[0].name, code: null };
  },

  async updateStatus(id: number, name: string) {
    const rows = await prisma.$queryRaw<{ id: number }[]>`
      SELECT id FROM holder_statuses WHERE id = ${id} LIMIT 1
    `;
    if (!rows.length) throw new NotFoundError(`Статус с ID ${id} не найден`);
    await prisma.$executeRaw`UPDATE holder_statuses SET name = ${name} WHERE id = ${id}`;
    return { id, name, code: null };
  },

  async getDistricts() {
    return prisma.holderDistrict.findMany({ orderBy: { name: 'asc' } });
  },

  async createDistrict(name: string) {
    return prisma.holderDistrict.create({ data: { name } });
  },

  async updateDistrict(id: number, name: string) {
    await prisma.holderDistrict.findUniqueOrThrow({ where: { id }, select: { id: true } });
    return prisma.holderDistrict.update({ where: { id }, data: { name } });
  },
};
