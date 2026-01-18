import { Prisma } from '@prisma/client';
import { TransactionStrategy } from './strategy.interface';
import { CreateTransactionInput } from '../transactions.schema';
import { BadRequestError } from '../../../utils/errors';
import { calculateBalance } from '../../../utils/balance';

export const pledgeStrategy: TransactionStrategy = {
  supportedOperations: ['PLEDGE'],

  async validate(data: CreateTransactionInput) {
    if (!data.holderFromId) {
      throw new BadRequestError('Требуется указать залогодателя');
    }
    if (!data.holderToId) {
      throw new BadRequestError('Требуется указать залогодержателя');
    }
    if (data.holderFromId === data.holderToId) {
      throw new BadRequestError('Залогодатель и залогодержатель совпадают');
    }
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    // Получить ЦБ залогодателя
    const security = await tx.security.findUnique({
      where: {
        holderId_emitentId_emissionId: {
          holderId: data.holderFromId!,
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
      throw new BadRequestError('Ценные бумаги залогодателя не найдены');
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
        `Недостаточно свободных акций для залога. Доступно: ${balance.available}`
      );
    }

    // Создать или обновить залог
    const existingPledge = await tx.securityPledge.findFirst({
      where: {
        securityId: security.id,
        pledgerId: data.holderFromId!,
        pledgeeId: data.holderToId!,
      },
    });

    if (existingPledge) {
      await tx.securityPledge.update({
        where: { id: existingPledge.id },
        data: {
          pledgedQuantity: { increment: data.quantity },
        },
      });
    } else {
      await tx.securityPledge.create({
        data: {
          securityId: security.id,
          pledgerId: data.holderFromId!,
          pledgeeId: data.holderToId!,
          pledgedQuantity: data.quantity,
        },
      });
    }

    // Уменьшить количество у залогодателя
    await tx.security.update({
      where: { id: security.id },
      data: { quantity: { decrement: data.quantity } },
    });

    return security;
  },
};

export const unpledgeStrategy: TransactionStrategy = {
  supportedOperations: ['UNPLEDGE'],

  async validate(data: CreateTransactionInput) {
    if (!data.holderFromId) {
      throw new BadRequestError('Требуется указать залогодателя');
    }
    if (!data.holderToId) {
      throw new BadRequestError('Требуется указать залогодержателя');
    }
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    // Получить ЦБ залогодателя
    const security = await tx.security.findUnique({
      where: {
        holderId_emitentId_emissionId: {
          holderId: data.holderFromId!,
          emitentId: data.emitentId,
          emissionId: data.emissionId,
        },
      },
      include: {
        pledgesOut: true,
      },
    });

    if (!security) {
      throw new BadRequestError('Ценные бумаги не найдены');
    }

    // Найти залог
    const pledge = await tx.securityPledge.findFirst({
      where: {
        securityId: security.id,
        pledgerId: data.holderFromId!,
        pledgeeId: data.holderToId!,
      },
    });

    if (!pledge) {
      throw new BadRequestError('Залог не найден');
    }

    if (data.quantity > pledge.pledgedQuantity) {
      throw new BadRequestError(
        `Недостаточно заложенных акций. В залоге: ${pledge.pledgedQuantity}`
      );
    }

    // Уменьшить залог
    if (pledge.pledgedQuantity === data.quantity) {
      // Полностью снять залог
      await tx.securityPledge.delete({
        where: { id: pledge.id },
      });
    } else {
      // Частично снять залог
      await tx.securityPledge.update({
        where: { id: pledge.id },
        data: {
          pledgedQuantity: { decrement: data.quantity },
        },
      });
    }

    // Вернуть количество залогодателю
    await tx.security.update({
      where: { id: security.id },
      data: { quantity: { increment: data.quantity } },
    });

    return security;
  },
};