import { Prisma } from '@prisma/client';
import { TransactionStrategy } from './strategy.interface';
import { CreateTransactionInput } from '../transactions.schema';
import { BadRequestError } from '../../../utils/errors';

export const emissionStrategy: TransactionStrategy = {
  supportedOperations: ['PRIMARY_INPUT', 'EMISSION', 'EMISSION_PLACEMENT'],

  async validate(data: CreateTransactionInput) {
    if (!data.holderToId) {
      throw new BadRequestError('Требуется указать получателя');
    }
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    // Получить или создать эмиссионный счет эмитента
    const txAny = tx as any;
    let emitentAccount = await txAny.emitentAccount?.findUnique({
      where: {
        emitentId_emissionId_accountType: {
          emitentId: data.emitentId,
          emissionId: data.emissionId,
          accountType: 'EMISSION',
        },
      },
    });

    // Если счет не существует, создать его (для обратной совместимости)
    if (!emitentAccount) {
      const emission = await tx.emission.findUnique({
        where: { id: data.emissionId },
      });

      if (!emission) {
        throw new BadRequestError('Эмиссия не найдена');
      }

      if (txAny.emitentAccount) {
        emitentAccount = await txAny.emitentAccount.create({
          data: {
            emitentId: data.emitentId,
            emissionId: data.emissionId,
            accountType: 'EMISSION',
            quantity: emission.count, // Использовать остаток из Emission.count
          },
        });

        // Проверить достаточность на эмиссионном счете
        if (emitentAccount.quantity < data.quantity) {
          throw new BadRequestError(
            `Недостаточно эмиссий на эмиссионном счете. Доступно: ${emitentAccount.quantity}, требуется: ${data.quantity}`
          );
        }

        // Списать с эмиссионного счета
        emitentAccount = await txAny.emitentAccount.update({
          where: { id: emitentAccount.id },
          data: { quantity: { decrement: data.quantity } },
        });

        // Записать операцию в историю счета
        if (txAny.emitentAccountTransaction) {
          await txAny.emitentAccountTransaction.create({
            data: {
              accountId: emitentAccount.id,
              quantity: data.quantity,
              operationType: 'DEBIT', // Списание с эмиссионного счета
              description: `Размещение ${data.quantity} ценных бумаг`,
            },
          });
        }
      }
    } else {
      // Проверить достаточность на эмиссионном счете
      if (emitentAccount.quantity < data.quantity) {
        throw new BadRequestError(
          `Недостаточно эмиссий на эмиссионном счете. Доступно: ${emitentAccount.quantity}, требуется: ${data.quantity}`
        );
      }

      // Списать с эмиссионного счета
      emitentAccount = await txAny.emitentAccount.update({
        where: { id: emitentAccount.id },
        data: { quantity: { decrement: data.quantity } },
      });

      // Записать операцию в историю счета
      if (txAny.emitentAccountTransaction) {
        await txAny.emitentAccountTransaction.create({
          data: {
            accountId: emitentAccount.id,
            quantity: data.quantity,
            operationType: 'DEBIT', // Списание с эмиссионного счета
            description: `Размещение ${data.quantity} ценных бумаг`,
          },
        });
      }
    }

    // Также обновить Emission.count для обратной совместимости
    await tx.emission.update({
      where: { id: data.emissionId },
      data: { count: { decrement: data.quantity } },
    });

    // Создать или обновить ЦБ получателя
    const security = await tx.security.upsert({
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
      },
    });

    return security;
  },
};