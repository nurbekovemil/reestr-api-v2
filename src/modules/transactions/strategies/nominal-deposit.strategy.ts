import { Prisma } from '@prisma/client';
import { TransactionStrategy } from './strategy.interface';
import { CreateTransactionInput } from '../transactions.schema';
import { BadRequestError } from '../../../utils/errors';
import { calculateBalance } from '../../../utils/balance';

export const nominalDepositStrategy: TransactionStrategy = {
  supportedOperations: ['NOMINAL_DEPOSIT', 'NOMINAL_WITHDRAW'],

  async validate(data: CreateTransactionInput, prismaClient?: any) {
    const { prisma } = await import('../../../config/database');
    const db = (prismaClient as Prisma.TransactionClient) || prisma;

    if (!data.holderFromId && !data.holderToId) {
      throw new BadRequestError('Требуется указать отправителя или получателя');
    }

    // Проверить, что получатель является номинальным держателем
    if (data.holderToId) {
      const holder = await db.holder.findUnique({
        where: { id: data.holderToId },
      });

      if (!holder) {
        throw new BadRequestError('Держатель не найден');
      }

      // Проверка будет работать после применения миграции
      const holderAny = holder as any;
      if (!holderAny.isNominalHolder && holderAny.holderRole !== 'NOMINAL') {
        throw new BadRequestError('Получатель должен быть номинальным держателем');
      }
    }

    // Проверить, что отправитель является номинальным держателем при выводе
    if (data.holderFromId) {
      const holder = await db.holder.findUnique({
        where: { id: data.holderFromId },
      });

      if (!holder) {
        throw new BadRequestError('Держатель не найден');
      }

      const holderAny = holder as any;
      if (!holderAny.isNominalHolder && holderAny.holderRole !== 'NOMINAL') {
        throw new BadRequestError('Отправитель должен быть номинальным держателем');
      }
    }
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    // Логика похожа на TransferStrategy, но с проверкой номинального держателя
    if (data.holderFromId) {
      // Вывод из номинального держания
      const fromSecurity = await tx.security.findUniqueOrThrow({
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

      const blocked = fromSecurity.block?.quantity ?? 0;
      const pledged = fromSecurity.pledgesOut.reduce(
        (sum, p) => sum + p.pledgedQuantity,
        0
      );
      const balance = calculateBalance(fromSecurity.quantity, blocked, pledged);

      if (balance.available < data.quantity) {
        throw new BadRequestError(
          `Недостаточно доступных ценных бумаг. Доступно: ${balance.available}, требуется: ${data.quantity}`
        );
      }

      await tx.security.update({
        where: { id: fromSecurity.id },
        data: { quantity: { decrement: data.quantity } },
      });
    }

    if (data.holderToId) {
      // Зачисление на счет номинального держателя
      const toSecurity = await tx.security.upsert({
        where: {
          holderId_emitentId_emissionId: {
            holderId: data.holderToId,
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
        },
      });

      return toSecurity;
    }

    return null;
  },
};
