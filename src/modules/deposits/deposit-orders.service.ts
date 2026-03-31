import { prisma } from '../../config/database';
import { NotFoundError, BadRequestError } from '../../utils/errors';

type DepositOrderStatus = 'PENDING' | 'PROCESSED' | 'REJECTED';

/**
 * Генерирует номер сводного приказа
 */
async function generateOrderNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `DEP-${year}-`;

  const lastOrder = await prisma.depositOrder.findFirst({
    where: {
      orderNumber: {
        startsWith: prefix,
      },
    },
    orderBy: {
      orderNumber: 'desc',
    },
  });

  let nextNumber = 1;
  if (lastOrder) {
    const lastNumberStr = lastOrder.orderNumber.replace(prefix, '');
    const lastNumber = parseInt(lastNumberStr, 10);
    if (!isNaN(lastNumber)) {
      nextNumber = lastNumber + 1;
    }
  }

  return `${prefix}${nextNumber.toString().padStart(6, '0')}`;
}

export const depositOrdersService = {
  /**
   * Создать сводный приказ на депонирование
   */
  async create(data: {
    depositoryId: number;
    orderDate?: Date;
    items: Array<{
      emitentId: number;
      emissionId: number;
      holderFromId?: number;
      holderToId?: number;
      quantity: number;
    }>;
  }, createdById?: number) {
    // Проверить, что депозитарий является номинальным держателем
    const depository = await prisma.holder.findUnique({
      where: { id: data.depositoryId },
    });

    if (!depository) {
      throw new NotFoundError('Депозитарий не найден');
    }

    const depositoryAny = depository as any;
    if (!depositoryAny.isNominalHolder && depositoryAny.holderRole !== 'NOMINAL') {
      throw new BadRequestError('Указанный держатель не является номинальным держателем');
    }

    const orderNumber = await generateOrderNumber();

    return prisma.depositOrder.create({
      data: {
        orderNumber,
        depositoryId: data.depositoryId,
        orderDate: data.orderDate || new Date(),
        status: 'PENDING',
        createdById: createdById ?? null,
        items: {
          create: data.items.map((item) => ({
            emitentId: item.emitentId,
            emissionId: item.emissionId,
            holderFromId: item.holderFromId ?? null,
            holderToId: item.holderToId ?? null,
            quantity: item.quantity,
            result: null, // Будет установлен при обработке
          })),
        },
      },
      include: {
        depository: true,
        items: {
          include: {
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
          },
        },
      },
    });
  },

  /**
   * Обработать сводный приказ
   */
  async process(id: number, processedBy: string) {
    const order = await prisma.depositOrder.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!order) {
      throw new NotFoundError('Сводный приказ не найден');
    }

    if (order.status !== 'PENDING') {
      throw new BadRequestError('Приказ уже обработан');
    }

    // Обработать каждый элемент приказа
    const results = await Promise.all(
      order.items.map(async (item: any) => {
        try {
          // Проверить наличие ценных бумаг у отправителя (если указан)
          if (item.holderFromId) {
            const security = await prisma.security.findUnique({
              where: {
                holderId_emitentId_emissionId: {
                  holderId: item.holderFromId,
                  emitentId: item.emitentId,
                  emissionId: item.emissionId,
                },
              },
            });

            if (!security || security.quantity < item.quantity) {
              return {
                itemId: item.id,
                result: '-',
                note: 'Недостаточно ценных бумаг у отправителя',
              };
            }
          }

          // Выполнить операцию (упрощенная версия)
          // В реальной реализации здесь должна быть логика создания транзакции
          return {
            itemId: item.id,
            result: '+',
            note: null,
          };
        } catch (error) {
          return {
            itemId: item.id,
            result: '-',
            note: error instanceof Error ? error.message : 'Ошибка обработки',
          };
        }
      })
    );

    // Обновить результаты в элементах приказа
    for (const result of results) {
      await prisma.depositOrderItem.update({
        where: { id: result.itemId },
        data: {
          result: result.result,
          note: result.note,
        },
      });
    }

    // Обновить статус приказа
    return prisma.depositOrder.update({
      where: { id },
      data: {
        status: 'PROCESSED',
        processedDate: new Date(),
        processedBy,
      },
      include: {
        depository: true,
        items: {
          include: {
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
        },
      },
    });
  },

  /**
   * Получить все сводные приказы
   */
  async findAll(query?: {
    depositoryId?: number;
    status?: DepositOrderStatus;
    emitentId?: number;
  }) {
    const where = {
      ...(query?.depositoryId && { depositoryId: query.depositoryId }),
      ...(query?.status && { status: query.status }),
      ...(query?.emitentId && {
        items: {
          some: {
            emitentId: query.emitentId,
          },
        },
      }),
    };
    
    return prisma.depositOrder.findMany({
      where,
      include: {
        depository: {
          select: {
            id: true,
            name: true,
          },
        },
        items: {
          include: {
            emitent: {
              select: {
                id: true,
                fullName: true,
              },
            },
          },
        },
      },
      orderBy: {
        orderDate: 'desc',
      },
    });
  },

  /**
   * Получить сводный приказ по ID
   */
  async findById(id: number) {
    const order = await prisma.depositOrder.findUnique({
      where: { id },
      include: {
        depository: true,
        items: {
          include: {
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
            transaction: {
              select: {
                id: true,
                operation: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundError('Сводный приказ не найден');
    }

    return order;
  },
};
