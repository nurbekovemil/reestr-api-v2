import { Prisma } from '@prisma/client';
import { TransactionStrategy } from './strategy.interface';
import { CreateTransactionInput } from '../transactions.schema';
import { BadRequestError } from '../../../utils/errors';
import { calculateBalance } from '../../../utils/balance';
import { prisma as prismaClient } from '../../../config/database';

export const redemptionStrategy: TransactionStrategy = {
  supportedOperations: ['REDEMPTION', 'BUYBACK', 'REPURCHASE'],

  async validate(data: CreateTransactionInput, prisma?: Prisma.TransactionClient) {
    const db = (prisma as Prisma.TransactionClient) || prismaClient;

    if (!data.holderFromId) {
      throw new BadRequestError('Требуется указать держателя, у которого выкупаются ценные бумаги');
    }

    // Проверить наличие ценных бумаг у держателя
    const security = await db.security.findUnique({
      where: {
        holderId_emitentId_emissionId: {
          holderId: data.holderFromId,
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
      throw new BadRequestError('Ценные бумаги не найдены у указанного держателя');
    }

    // Проверить доступное количество с учетом блокировок и залогов
      const blocked = security.block?.quantity ?? 0;
      const pledged = security.pledgesOut.reduce(
        (sum: number, p: any) => sum + p.pledgedQuantity,
        0
      );
    const balance = calculateBalance(security.quantity, blocked, pledged);

    if (balance.available < data.quantity) {
      throw new BadRequestError(
        `Недостаточно доступных ценных бумаг. Всего: ${security.quantity}, заблокировано: ${blocked}, в залоге: ${pledged}, доступно: ${balance.available}, требуется: ${data.quantity}`
      );
    }
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    // Получить ценную бумагу держателя
    const fromSecurity = await tx.security.findUniqueOrThrow({
      where: {
        holderId_emitentId_emissionId: {
          holderId: data.holderFromId!,
          emitentId: data.emitentId,
          emissionId: data.emissionId,
        },
      },
    });

    // Списать у держателя
    await tx.security.update({
      where: { id: fromSecurity.id },
      data: { quantity: { decrement: data.quantity } },
    });

    // Если количество стало 0, можно удалить запись (или оставить для истории)
    if (fromSecurity.quantity === data.quantity) {
      // Оставляем запись с quantity = 0 для истории
    }

    // Получить или создать балансовый счет эмитента
    let balanceAccount = await (tx as any).emitentAccount.findUnique({
      where: {
        emitentId_emissionId_accountType: {
          emitentId: data.emitentId,
          emissionId: data.emissionId,
          accountType: 'BALANCE',
        },
      },
    });

    // Если счет не существует, создать его
    if (!balanceAccount) {
      balanceAccount = await (tx as any).emitentAccount.create({
        data: {
          emitentId: data.emitentId,
          emissionId: data.emissionId,
          accountType: 'BALANCE',
          quantity: 0,
        },
      });
    }

    // Зачислить на балансовый счет эмитента
    balanceAccount = await (tx as any).emitentAccount.update({
      where: { id: balanceAccount.id },
      data: { quantity: { increment: data.quantity } },
    });

    // Записать операцию в историю балансового счета
    await (tx as any).emitentAccountTransaction.create({
      data: {
        accountId: balanceAccount.id,
        quantity: data.quantity,
        operationType: 'CREDIT', // Зачисление на балансовый счет
        description: `Выкуп ${data.quantity} ценных бумаг эмитентом`,
      },
    });

    // Вернуть исходную ценную бумагу (для связи с транзакцией)
    return fromSecurity;
  },
};
