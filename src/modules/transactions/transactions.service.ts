import { prisma } from '../../config/database';
import { CreateTransactionInput } from './transactions.schema';
import { strategyRegistry } from './strategies/strategy.registry';
import { NotFoundError, BadRequestError } from '../../utils/errors';
import { notificationsService } from '../notifications/notifications.service';

export const transactionsService = {
  async create(data: CreateTransactionInput, createdById?: number) {
    // Инициализировать registry при первом вызове
    await strategyRegistry.initialize();

    // Получить стратегию
    const strategy = strategyRegistry.getStrategy(data.operationId);

    // Валидация
    await strategy.validate(data, prisma);

    // Выполнить в транзакции
    return prisma.$transaction(async (tx) => {
      // Валидация документа
      if (data.documentId) {
        const doc = await tx.document.findUnique({
          where: { id: data.documentId },
          select: { id: true, emitentId: true, incomingNumber: true, transaction: { select: { id: true } } },
        });
        if (!doc) {
          throw new BadRequestError(`Документ с ID ${data.documentId} не найден`);
        }
        if (doc.emitentId !== data.emitentId) {
          throw new BadRequestError(`Документ ${doc.incomingNumber} не принадлежит эмитенту транзакции`);
        }
        if (doc.transaction) {
          throw new BadRequestError(`Документ ${doc.incomingNumber} уже привязан к транзакции #${doc.transaction.id}`);
        }
      }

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
          documentId: data.documentId ?? null,
          createdById: createdById ?? null,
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

      // Обновить статус документа
      if (data.documentId) {
        await tx.document.update({
          where: { id: data.documentId },
          data: { status: 'PROCESSED', processedDate: new Date() },
        });
      }

      // Отправить уведомление эмитенту об изменении в реестре
      const operation = await tx.transactionOperation.findUnique({
        where: { id: data.operationId },
      });

      if (operation) {
        await notificationsService.notifyRegistryChange(
          data.emitentId,
          `Операция: ${operation.name}. Количество: ${data.quantity}`,
          createdById,
          {
            transactionId: transaction.id,
            operationId: data.operationId,
            operationName: operation.name,
            quantity: data.quantity,
          }
        );

        // Проверить крупных держателей после передачи ценных бумаг
        if (data.holderToId) {
          // Выполнить проверку асинхронно после коммита транзакции
          setTimeout(() => {
            notificationsService
              .checkAndNotifyLargeHolders(
                data.emitentId,
                data.emissionId,
                data.holderToId!
              )
              .catch(console.error);
          }, 100);
        }

        // Уведомить о счете неустановленных лиц при расхождениях (асинхронно)
        if (operation.code === 'PRIMARY_INPUT' || operation.code === 'EMISSION' || operation.code === 'EMISSION_PLACEMENT') {
          setTimeout(async () => {
            try {
              const emission = await prisma.emission.findUnique({
                where: { id: data.emissionId },
                include: {
                  securities: true,
                },
              });

              if (emission) {
                const totalPlaced = emission.securities.reduce(
                  (sum, s) => sum + s.quantity,
                  0
                );

                if (totalPlaced < emission.startCount) {
                  await notificationsService.create(
                    data.emitentId,
                    'UNIDENTIFIED_SECURITIES',
                    `Обнаружено расхождение при размещении эмиссии. Размещено: ${totalPlaced}, всего: ${emission.startCount}`,
                    {
                      emissionId: data.emissionId,
                      placed: totalPlaced,
                      total: emission.startCount,
                      difference: emission.startCount - totalPlaced,
                    },
                    createdById
                  );
                }
              }
            } catch (error) {
              console.error('Ошибка проверки расхождений:', error);
            }
          }, 100);
        }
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
              type: { select: { id: true, name: true } },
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
                  type: { select: { id: true, name: true } },
                },
              },
            },
          },
          document: {
            select: { id: true, incomingNumber: true, documentName: true, status: true },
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
            type: { select: { id: true, name: true } },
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
                type: { select: { id: true, name: true } },
              },
            },
          },
        },
        document: {
          select: { id: true, incomingNumber: true, documentName: true, status: true, receivedDate: true, processedDate: true },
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
    const where = {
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
    };
    
    return prisma.transaction.findMany({
      where,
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
        document: {
          select: { id: true, incomingNumber: true, documentName: true, status: true },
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
