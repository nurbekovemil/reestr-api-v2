import { Prisma } from '@prisma/client';
import { TransactionStrategy } from './strategy.interface';
import { CreateTransactionInput } from '../transactions.schema';
import { BadRequestError } from '../../../utils/errors';

export const conversionStrategy: TransactionStrategy = {
  supportedOperations: ['CONVERSION'],

  async validate(data: CreateTransactionInput, prismaClient?: any) {
    if (!data.holderFromId) {
      throw new BadRequestError('Требуется указать держателя');
    }
    // Для конвертации требуется указать как старую, так и новую эмиссию
    // emissionId - новая эмиссия
    // data.emissionFromId - старая эмиссия (будет в расширенных полях)
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    // Получить держателя и его ценные бумаги старого выпуска
    // Для конвертации требуется дополнительное поле emissionFromId
    // В реальной реализации это должно быть передано через расширенные параметры

    if (!data.holderFromId) {
      throw new BadRequestError('Требуется указать держателя');
    }

    // Получить все ценные бумаги держателя по старой эмиссии
    // В данном случае используем emissionId как старую эмиссию
    const fromSecurities = await tx.security.findMany({
      where: {
        holderId: data.holderFromId,
        emitentId: data.emitentId,
        emissionId: data.emissionId, // Старая эмиссия
      },
    });

    if (fromSecurities.length === 0) {
      throw new BadRequestError('Ценные бумаги старого выпуска не найдены');
    }

    const totalFromQuantity = fromSecurities.reduce(
      (sum, s) => sum + s.quantity,
      0
    );

    if (totalFromQuantity < data.quantity) {
      throw new BadRequestError(
        `Недостаточно ценных бумаг старого выпуска. Доступно: ${totalFromQuantity}, требуется: ${data.quantity}`
      );
    }

    // Списать старые ценные бумаги
    for (const security of fromSecurities) {
      if (data.quantity <= 0) break;

      const toDecrement = Math.min(security.quantity, data.quantity);
      await tx.security.update({
        where: { id: security.id },
        data: { quantity: { decrement: toDecrement } },
      });

      data.quantity -= toDecrement;
    }

    // Для конвертации требуется новая эмиссия
    // В реальной реализации это должно быть в data.newEmissionId
    // Здесь предполагаем, что конвертация 1:1 или требуется коэффициент
    // Зачислить новые ценные бумаги на эмиссионный счет, затем на счет держателя
    // Упрощенная логика - требуется дополнительный параметр newEmissionId

    // Вернуть первую ценную бумагу старого выпуска для связи с транзакцией
    return fromSecurities[0];
  },
};
