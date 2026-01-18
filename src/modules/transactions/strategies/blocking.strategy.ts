import { Prisma } from '@prisma/client';
import { TransactionStrategy } from './strategy.interface';
import { CreateTransactionInput } from '../transactions.schema';
import { BadRequestError } from '../../../utils/errors';
import { calculateBalance } from '../../../utils/balance';

export const blockingStrategy: TransactionStrategy = {
  supportedOperations: ['LOCKING', 'ARREST'],

  async validate(data: CreateTransactionInput) {
    if (!data.holderToId) {
      throw new BadRequestError('Требуется указать держателя');
    }
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    // Получить ЦБ
    const security = await tx.security.findUnique({
      where: {
        holderId_emitentId_emissionId: {
          holderId: data.holderToId!,
          emitentId: data.emitentId,
          emissionId: data.emissionId,
        },
      },
      include: {
        block: true,
        pledgesOut: true,
      },
    });

    if (!security) {
      throw new BadRequestError('Ценные бумаги не найдены');
    }

    // Проверить доступное количество
    const blocked = security.block?.quantity ?? 0;
    const pledged = security.pledgesOut.reduce(
      (sum, p) => sum + p.pledgedQuantity,
      0
    );
    const balance = calculateBalance(security.quantity, blocked, pledged);

    if (data.quantity > balance.available) {
      throw new BadRequestError(
        `Недостаточно свободных акций для блокировки. Доступно: ${balance.available}`
      );
    }

    // Обновить или создать блок
    if (security.block) {
      await tx.securityBlock.update({
        where: { securityId: security.id },
        data: {
          quantity: { increment: data.quantity },
        },
      });
    } else {
      await tx.securityBlock.create({
        data: {
          securityId: security.id,
          quantity: data.quantity,
          blockDate: new Date(data.contractDate),
        },
      });
    }

    // Уменьшить количество у держателя
    await tx.security.update({
      where: { id: security.id },
      data: { quantity: { decrement: data.quantity } },
    });

    return security;
  },
};

export const unblockingStrategy: TransactionStrategy = {
  supportedOperations: ['UNBLOCKING', 'ARREST_REMOVAL'],

  async validate(data: CreateTransactionInput) {
    if (!data.holderToId) {
      throw new BadRequestError('Требуется указать держателя');
    }
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    // Получить ЦБ с блоком
    const security = await tx.security.findUnique({
      where: {
        holderId_emitentId_emissionId: {
          holderId: data.holderToId!,
          emitentId: data.emitentId,
          emissionId: data.emissionId,
        },
      },
      include: {
        block: true,
      },
    });

    if (!security) {
      throw new BadRequestError('Ценные бумаги не найдены');
    }

    if (!security.block) {
      throw new BadRequestError('Блокировка не найдена');
    }

    if (data.quantity > security.block.quantity) {
      throw new BadRequestError(
        `Недостаточно заблокированных акций. Заблокировано: ${security.block.quantity}`
      );
    }

    // Уменьшить блокировку
    if (security.block.quantity === data.quantity) {
      // Полностью снять блокировку
      await tx.securityBlock.update({
        where: { securityId: security.id },
        data: {
          unblockDate: new Date(data.contractDate),
        },
      });
      // Удалить блок если количество стало 0
      await tx.securityBlock.delete({
        where: { securityId: security.id },
      });
    } else {
      // Частично снять блокировку
      await tx.securityBlock.update({
        where: { securityId: security.id },
        data: {
          quantity: { decrement: data.quantity },
          unblockDate: new Date(data.contractDate),
        },
      });
    }

    // Вернуть количество держателю
    await tx.security.update({
      where: { id: security.id },
      data: { quantity: { increment: data.quantity } },
    });

    return security;
  },
};