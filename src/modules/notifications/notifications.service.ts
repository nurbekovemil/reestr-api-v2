import { prisma } from '../../config/database';
import { NotFoundError } from '../../utils/errors';

type NotificationType = 'REGISTRY_CHANGE' | 'LARGE_HOLDER' | 'MONTHLY_REPORT' | 'ANNUAL_LIST' | 'OPERATION_COMPLETED' | 'UNIDENTIFIED_SECURITIES' | 'OTHER';

export const notificationsService = {
  /**
   * Создать уведомление эмитенту
   */
  async create(
    emitentId: number,
    type: NotificationType,
    message: string,
    metadata?: any,
    createdById?: number
  ) {
    await prisma.emitent.findUniqueOrThrow({
      where: { id: emitentId },
    });

    return prisma.notification.create({
      data: {
        emitentId,
        type,
        message,
        metadata: metadata ? JSON.parse(JSON.stringify(metadata)) : null,
        sentDate: new Date(),
        isRead: false,
        createdById: createdById ?? null,
      },
    });
  },

  /**
   * Получить все уведомления для эмитента
   */
  async findByEmitent(
    emitentId: number,
    options?: {
      isRead?: boolean;
      type?: NotificationType;
      limit?: number;
    }
  ) {
    return prisma.notification.findMany({
      where: {
        emitentId,
        ...(options?.isRead !== undefined && { isRead: options.isRead }),
        ...(options?.type && { type: options.type }),
      },
      orderBy: {
        sentDate: 'desc',
      },
      ...(options?.limit && { take: options.limit }),
    });
  },

  /**
   * Отметить уведомление как прочитанное
   */
  async markAsRead(id: number) {
    const notification = await prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundError('Уведомление не найдено');
    }

    return prisma.notification.update({
      where: { id },
      data: {
        isRead: true,
        readDate: new Date(),
      },
    });
  },

  /**
   * Отметить все уведомления эмитента как прочитанные
   */
  async markAllAsRead(emitentId: number) {
    await prisma.emitent.findUniqueOrThrow({
      where: { id: emitentId },
    });

    return prisma.notification.updateMany({
      where: {
        emitentId,
        isRead: false,
      },
      data: {
        isRead: true,
        readDate: new Date(),
      },
    });
  },

  /**
   * Уведомление о изменении в реестре
   */
  async notifyRegistryChange(
    emitentId: number,
    description: string,
    createdById?: number,
    metadata?: any
  ) {
    return this.create(
      emitentId,
      'REGISTRY_CHANGE',
      `Изменение в реестре: ${description}`,
      metadata,
      createdById
    );
  },

  /**
   * Уведомление о появлении крупного держателя (>5%)
   */
  async notifyLargeHolder(
    emitentId: number,
    holderId: number,
    holderName: string,
    percentage: number
  ) {
    return this.create(
      emitentId,
      'LARGE_HOLDER',
      `Появление крупного держателя: ${holderName} (${percentage.toFixed(2)}%)`,
      {
        holderId,
        holderName,
        percentage,
      }
    );
  },

  /**
   * Создать ежемесячный отчет о проведенных операциях
   */
  async createMonthlyReport(emitentId: number, year: number, month: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const transactions = await prisma.transaction.count({
      where: {
        emitentId,
        contractDate: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    return this.create(
      emitentId,
      'MONTHLY_REPORT',
      `Ежемесячный отчет: ${transactions} операций за ${month}/${year}`,
      {
        year,
        month,
        transactionCount: transactions,
        periodStart: startDate,
        periodEnd: endDate,
      }
    );
  },

  /**
   * Проверить и уведомить о крупных держателях после транзакции
   */
  async checkAndNotifyLargeHolders(
    emitentId: number,
    emissionId: number,
    holderId: number
  ) {
    // Получить все ценные бумаги эмитента для расчета процентов
    const allSecurities = await prisma.security.findMany({
      where: {
        emitentId,
        emissionId,
      },
      include: {
        holder: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    const totalQuantity = allSecurities.reduce(
      (sum, s) => sum + s.quantity,
      0
    );

    if (totalQuantity === 0) return;

    // Найти держателя и проверить его долю
    const holderSecurities = allSecurities.find(
      (s) => s.holderId === holderId
    );

    if (holderSecurities) {
      const percentage = (holderSecurities.quantity * 100) / totalQuantity;

      // Уведомить если доля >= 5%
      if (percentage >= 5) {
        await this.notifyLargeHolder(
          emitentId,
          holderSecurities.holder.id,
          holderSecurities.holder.name,
          percentage
        );
      }
    }
  },
};
