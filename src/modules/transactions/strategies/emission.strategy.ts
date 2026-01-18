import { Prisma } from '@prisma/client';
import { TransactionStrategy } from './strategy.interface';
import { CreateTransactionInput } from '../transactions.schema';
import { BadRequestError } from '../../../utils/errors';
import { emissionsService } from '../../emissions/emissions.service';

export const emissionStrategy: TransactionStrategy = {
  supportedOperations: ['PRIMARY_INPUT', 'EMISSION', 'EMISSION_PLACEMENT'],

  async validate(data: CreateTransactionInput) {
    if (!data.holderToId) {
      throw new BadRequestError('Требуется указать получателя');
    }
  },

  async execute(data: CreateTransactionInput, tx: Prisma.TransactionClient) {
    // Проверить остаток эмиссии
    const emission = await tx.emission.findUnique({
      where: { id: data.emissionId },
    });

    if (!emission) {
      throw new BadRequestError('Эмиссия не найдена');
    }

    if (emission.count < data.quantity) {
      throw new BadRequestError(
        `Недостаточно эмиссий. Доступно: ${emission.count}, требуется: ${data.quantity}`
      );
    }

    // Списать из остатка эмиссии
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