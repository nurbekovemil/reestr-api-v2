import { Prisma } from '@prisma/client';
import { TransactionStrategy } from './strategy.interface';
import { CreateTransactionInput } from '../transactions.schema';
import { BadRequestError } from '../../../utils/errors';
import { calculateBalance } from '../../../utils/balance';

export const trustManagementStrategy: TransactionStrategy = {
  supportedOperations: ['TRUST_MANAGEMENT', 'TRUST_MANAGEMENT_RETURN'],

  async validate(data: CreateTransactionInput, prismaClient?: any) {
    const { prisma } = await import('../../../config/database');
    const db = (prismaClient as Prisma.TransactionClient) || prisma;

    if (!data.holderFromId && !data.holderToId) {
      throw new BadRequestError('Требуется указать отправителя или получателя');
    }

    // Проверить, что получатель является управляющим
    if (data.holderToId) {
      const holder = await db.holder.findUnique({
        where: { id: data.holderToId },
      });

      if (!holder) {
        throw new BadRequestError('Держатель не найден');
      }

      const holderAny = holder as any;
      if (!holderAny.isManager && holderAny.holderRole !== 'MANAGER') {
        throw new BadRequestError('Получатель должен быть управляющим ценными бумагами');
      }
    }

    // При возврате проверяем, что отправитель - управляющий
    if (data.holderFromId && data.operationId) {
      const operation = await db.transactionOperation.findUnique({
        where: { id: data.operationId },
      });

      if (operation?.code === 'TRUST_MANAGEMENT_RETURN') {
        const holder = await db.holder.findUnique({
          where: { id: data.holderFromId },
        });

        if (holder) {
          const holderAny = holder as any;
          if (!holderAny.isManager && holderAny.holderRole !== 'MANAGER') {
            throw new BadRequestError('Отправитель должен быть управляющим ценными бумагами');
          }
        }
      }
    }
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    const operation = await tx.transactionOperation.findUnique({
      where: { id: data.operationId },
    });

    if (operation?.code === 'TRUST_MANAGEMENT') {
      // Передача в доверительное управление
      if (!data.holderFromId || !data.holderToId) {
        throw new BadRequestError('Требуются отправитель и получатель');
      }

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

      // Списать у собственника
      await tx.security.update({
        where: { id: fromSecurity.id },
        data: { quantity: { decrement: data.quantity } },
      });

      // Зачислить управляющему (с пометкой ДУ)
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
          holderId: data.holderToId,
          emitentId: data.emitentId,
          emissionId: data.emissionId,
          quantity: data.quantity,
          purchasedDate: new Date(data.contractDate),
        },
      });

      return toSecurity;
    } else if (operation?.code === 'TRUST_MANAGEMENT_RETURN') {
      // Возврат из доверительного управления
      if (!data.holderFromId || !data.holderToId) {
        throw new BadRequestError('Требуются отправитель (управляющий) и получатель (собственник)');
      }

      const fromSecurity = await tx.security.findUniqueOrThrow({
        where: {
          holderId_emitentId_emissionId: {
            holderId: data.holderFromId,
            emitentId: data.emitentId,
            emissionId: data.emissionId,
          },
        },
      });

      if (fromSecurity.quantity < data.quantity) {
        throw new BadRequestError(
          `Недостаточно ценных бумаг у управляющего. Доступно: ${fromSecurity.quantity}, требуется: ${data.quantity}`
        );
      }

      // Списать у управляющего
      await tx.security.update({
        where: { id: fromSecurity.id },
        data: { quantity: { decrement: data.quantity } },
      });

      // Зачислить собственнику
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
          holderId: data.holderToId,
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
