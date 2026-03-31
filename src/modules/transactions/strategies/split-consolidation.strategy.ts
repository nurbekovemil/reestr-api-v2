import { Prisma } from '@prisma/client';
import { TransactionStrategy } from './strategy.interface';
import { CreateTransactionInput } from '../transactions.schema';
import { BadRequestError } from '../../../utils/errors';

export const splitConsolidationStrategy: TransactionStrategy = {
  supportedOperations: ['SPLIT', 'CONSOLIDATION'],

  async validate(data: CreateTransactionInput, prismaClient?: any) {
    // Для дробления/консолидации требуется коэффициент
    // В реальной реализации это должно быть в data.coefficient
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    const operation = await tx.transactionOperation.findUnique({
      where: { id: data.operationId },
    });

    if (!operation) {
      throw new BadRequestError('Операция не найдена');
    }

    // Получить все ценные бумаги по эмиссии
    const securities = await tx.security.findMany({
      where: {
        emitentId: data.emitentId,
        emissionId: data.emissionId,
      },
    });

    if (securities.length === 0) {
      throw new BadRequestError('Ценные бумаги не найдены');
    }

    // Коэффициент дробления/консолидации
    // Для дробления: coefficient > 1 (например, 2 означает, что 1 акция становится 2)
    // Для консолидации: coefficient < 1 (например, 0.5 означает, что 2 акции становятся 1)
    // В данном случае используем quantity как коэффициент
    // В реальной реализации это должно быть в data.coefficient
    const coefficient = data.quantity;

    if (coefficient <= 0) {
      throw new BadRequestError('Коэффициент должен быть положительным');
    }

    // Блокировать все операции по лицевым счетам держателей
    // Обновить количество у всех держателей
    for (const security of securities) {
      const newQuantity = Math.floor(security.quantity * coefficient);
      
      // Учесть дробные акции
      const fractionalPart = (security.quantity * coefficient) % 1;
      
      if (fractionalPart > 0 && operation.code === 'SPLIT') {
        // При дроблении дробные акции учитываются отдельно
        // В реальной реализации нужно создать запись о дробных акциях
      }

      await tx.security.update({
        where: { id: security.id },
        data: {
          quantity: newQuantity,
        },
      });
    }

    // Также обновить количество в эмиссии
    const emission = await tx.emission.findUniqueOrThrow({
      where: { id: data.emissionId },
    });

    const newStartCount = Math.floor(emission.startCount * coefficient);
    const newCount = Math.floor(emission.count * coefficient);

    await tx.emission.update({
      where: { id: data.emissionId },
      data: {
        startCount: newStartCount,
        count: newCount,
      },
    });

    // Обновить эмиссионный счет если существует
    const txAny = tx as any;
    if (txAny.emitentAccount) {
      const emissionAccount = await txAny.emitentAccount.findUnique({
        where: {
          emitentId_emissionId_accountType: {
            emitentId: data.emitentId,
            emissionId: data.emissionId,
            accountType: 'EMISSION',
          },
        },
      });

      if (emissionAccount) {
        const newAccountQuantity = Math.floor(emissionAccount.quantity * coefficient);
        await txAny.emitentAccount.update({
          where: { id: emissionAccount.id },
          data: {
            quantity: newAccountQuantity,
          },
        });
      }
    }

    return securities[0];
  },
};
