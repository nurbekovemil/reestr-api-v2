import { prisma } from '../../config/database';
import { CreateTransactionInput } from './transactions.schema';
import { strategyRegistry } from './strategies/strategy.registry';
import { NotFoundError } from '../../utils/errors';

export const transactionsService = {
  async create(data: CreateTransactionInput) {
    // Инициализировать registry при первом вызове
    await strategyRegistry.initialize();

    // Получить стратегию
    const strategy = strategyRegistry.getStrategy(data.operationId);

    // Валидация
    await strategy.validate(data, prisma);

    // Выполнить в транзакции
    return prisma.$transaction(async (tx) => {
      // Создать запись транзакции
      const transaction = await tx.transaction.create({
        data: {
          operationId: data.operationId,
          emitentId: data.emitentId,
          emissionId: data.emissionId,
          holderFromId: data.holderFromId ?? null,
          holderToId: data.holderToId ?? null,
          quantity: data.quantity,
          amount: data.amount ?? null,
          contractDate: new Date(data.contractDate),
          isExchange: data.isExchange ?? false,
        },
      });

      // Выполнить бизнес-логику
      const security = await strategy.execute(data, tx);

      // Обновить связь с security если есть
      if (security) {
        await tx.transaction.update({
          where: { id: transaction.id },
          data: { securityId: security.id },
        });
      }

      // Вернуть полную транзакцию (используем tx вместо prisma для видимости внутри транзакции)
      const fullTransaction = await tx.transaction.findUnique({
        where: { id: transaction.id },
        include: {
          operation: true,
          emitent: {
            select: {
              id: true,
              fullName: true,
              shortName: true,
            },
          },
          emission: {
            include: {
              type: true,
            },
          },
          holderFrom: {
            select: {
              id: true,
              name: true,
            },
          },
          holderTo: {
            select: {
              id: true,
              name: true,
            },
          },
          security: {
            include: {
              emission: {
                include: {
                  type: true,
                },
              },
            },
          },
        },
      });

      if (!fullTransaction) {
        throw new NotFoundError('Транзакция не найдена');
      }

      return fullTransaction;
    });
  },

  async findById(id: number) {
    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        operation: true,
        emitent: {
          select: {
            id: true,
            fullName: true,
            shortName: true,
          },
        },
        emission: {
          include: {
            type: true,
          },
        },
        holderFrom: {
          select: {
            id: true,
            name: true,
          },
        },
        holderTo: {
          select: {
            id: true,
            name: true,
          },
        },
        security: {
          include: {
            emission: {
              include: {
                type: true,
              },
            },
          },
        },
      },
    });

    if (!transaction) {
      throw new NotFoundError('Транзакция не найдена');
    }

    return transaction;
  },

  async findAll(query?: {
    emitentId?: number;
    emissionId?: number;
    holderId?: number;
    startDate?: Date;
    endDate?: Date;
  }) {
    return prisma.transaction.findMany({
      where: {
        ...(query?.emitentId && { emitentId: query.emitentId }),
        ...(query?.emissionId && { emissionId: query.emissionId }),
        ...(query?.holderId && {
          OR: [
            { holderFromId: query.holderId },
            { holderToId: query.holderId },
          ],
        }),
        ...(query?.startDate &&
          query?.endDate && {
            contractDate: {
              gte: query.startDate,
              lte: query.endDate,
            },
          }),
      },
      include: {
        operation: true,
        emitent: {
          select: {
            id: true,
            fullName: true,
          },
        },
        emission: {
          select: {
            id: true,
            regNumber: true,
          },
        },
        holderFrom: {
          select: {
            id: true,
            name: true,
          },
        },
        holderTo: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  },

  async getOperations() {
    return prisma.transactionOperation.findMany({
      orderBy: { name: 'asc' },
    });
  },
};