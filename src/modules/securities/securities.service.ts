import { prisma } from '../../config/database';
import { SecurityQuery } from './securities.schema';
import { NotFoundError } from '../../utils/errors';
import { calculateBalance } from '../../utils/balance';

export const securitiesService = {
  async findAll(query: SecurityQuery = {}) {
    const where = {
      ...(query.holderId && { holderId: query.holderId }),
      ...(query.emitentId && { emitentId: query.emitentId }),
      ...(query.emissionId && { emissionId: query.emissionId }),
    };
    
    return prisma.security.findMany({
      where,
      include: {
        holder: {
          include: {
            type: true,
            status: { select: { id: true, name: true } },
            district: true,
          },
        },
        emitent: {
          select: {
            id: true,
            fullName: true,
            shortName: true,
          },
        },
        emission: {
          include: {
            type: { select: { id: true, name: true } },
          },
        },
        block: true,
        pledgesOut: true,
      },
      orderBy: {
        purchasedDate: 'desc',
      },
    });
  },

  async findById(id: number) {
    const security = await prisma.security.findUnique({
      where: { id },
      include: {
        holder: {
          include: {
            type: true,
            status: { select: { id: true, name: true } },
            district: true,
          },
        },
        emitent: true,
        emission: {
          include: {
            type: { select: { id: true, name: true } },
          },
        },
        block: true,
        pledgesOut: {
          include: {
            pledgee: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!security) {
      throw new NotFoundError('Ценная бумага не найдена');
    }

    // Рассчитать баланс
    const blocked = security.block?.quantity ?? 0;
    const pledged = security.pledgesOut.reduce(
      (sum, p) => sum + p.pledgedQuantity,
      0
    );

    const balance = calculateBalance(security.quantity, blocked, pledged);

    return {
      ...security,
      balance,
    };
  },

  async findByHolderEmitentEmission(
    holderId: number,
    emitentId: number,
    emissionId: number
  ) {
    return prisma.security.findUnique({
      where: {
        holderId_emitentId_emissionId: {
          holderId,
          emitentId,
          emissionId,
        },
      },
      include: {
        block: true,
        pledgesOut: true,
      },
    });
  },

  async getByEmitent(emitentId: number, emissionTypeId?: number) {
    return prisma.security.findMany({
      where: {
        emitentId,
        ...(emissionTypeId && {
          emission: {
            typeId: emissionTypeId,
          },
        }),
      },
      include: {
        holder: {
          include: {
            district: true,
          },
        },
        emission: {
          include: {
            type: { select: { id: true, name: true } },
          },
        },
        block: true,
        pledgesOut: true,
      },
    });
  },
};