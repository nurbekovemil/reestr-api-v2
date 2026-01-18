import { Prisma } from '@prisma/client';
import { TransactionStrategy } from './strategy.interface';
import { CreateTransactionInput } from '../transactions.schema';
import { BadRequestError } from '../../../utils/errors';
import { calculateBalance } from '../../../utils/balance';
import { prisma } from '../../../config/database';

export const transferStrategy: TransactionStrategy = {
  supportedOperations: [
    'SALE',
    'DONATION',
    'INHERITANCE',
    'TRANSFER',
    'EXCHANGE',
    'NOMINEE_TRANSFER',
    'GRATUITOUS_TRANSFER',
    'TRUST_MANAGEMENT',
    'TRUST_MANAGEMENT_RETURN',
    'AUCTION_PURCHASE',
    'MONEY_AUCTION',
    'CLOSE_MONEY_AUCTION',
    'TRANSIT',
    'ACCOUNT_MERGE',
    'REISSUE',
    'POWER_OF_ATTORNEY_SALE',
    'SHARE_DISTRIBUTION',
    'MANAGER_TRANSFER',
    'DISTRIBUTION_5_PERCENT',
    'FOR_MEETING',
    'FROM_MEETING',
    'DISTRIBUTION_40_PERCENT',
    'WITHDRAW_SHARES',
    'FOUNDERS_ISSUE',
    'PAY_DIVIDENDS_SECURITIES',
    'FUND_CONTRIBUTION',
  ],

  async validate(data: CreateTransactionInput) {
    if (!data.holderFromId) {
      throw new BadRequestError('Требуется указать отправителя');
    }
    if (!data.holderToId) {
      throw new BadRequestError('Требуется указать получателя');
    }
    if (data.holderFromId === data.holderToId) {
      throw new BadRequestError('Отправитель и получатель совпадают');
    }
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    // 1. Получить ЦБ отправителя
    const fromSecurity = await tx.security.findUnique({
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

    if (!fromSecurity) {
      throw new BadRequestError('Ценные бумаги отправителя не найдены');
    }

    // 2. Рассчитать доступное количество
    const blocked = fromSecurity.block?.quantity ?? 0;
    const pledged = fromSecurity.pledgesOut.reduce(
      (sum, p) => sum + p.pledgedQuantity,
      0
    );
    const balance = calculateBalance(
      fromSecurity.quantity,
      blocked,
      pledged
    );

    if (data.quantity > balance.available) {
      throw new BadRequestError(
        `Недостаточно свободных акций. Доступно: ${balance.available} ` +
        `(всего: ${balance.total}, заблокировано: ${balance.blocked}, ` +
        `в залоге: ${balance.pledged})`
      );
    }

    // 3. Списать у отправителя
    await tx.security.update({
      where: { id: fromSecurity.id },
      data: { quantity: { decrement: data.quantity } },
    });

    // 4. Начислить получателю
    const toSecurity = await tx.security.upsert({
      where: {
        holderId_emitentId_emissionId: {
          holderId: data.holderToId!,
          emitentId: data.emitentId,
          emissionId: data.emissionId,
        },
      },
      update: {
        quantity: { increment: data.quantity },
      },
      create: {
        holderId: data.holderToId!,
        emitentId: data.emitentId,
        emissionId: data.emissionId,
        quantity: data.quantity,
        purchasedDate: new Date(data.contractDate),
        typeId: 1, // STOCK - будет из константы
        statusId: 1, // ACTIVE - будет из константы
        attitudeId: 1, // SHAREHOLDER - будет из константы
      },
    });

    return toSecurity;
  },
};