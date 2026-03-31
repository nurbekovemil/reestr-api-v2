import { z } from 'zod';

export const createTransactionSchema = z.object({
  body: z.object({
    operationId: z.number().int().positive('Тип операции обязателен'),
    emitentId: z.number().int().positive('Эмитент обязателен'),
    emissionId: z.number().int().positive('Эмиссия обязательна'),
    holderFromId: z.number().int().positive().optional().nullable(),
    holderToId: z.number().int().positive().optional().nullable(),
    quantity: z.number().int().positive('Количество должно быть положительным'),
    amount: z.number().nonnegative().optional().nullable(),
    contractDate: z.string().datetime('Неверный формат даты'),
    isExchange: z.boolean().optional().default(false),
    documentId: z.number().int().positive().optional().nullable(),
  }),
});

export const getTransactionSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
});

export const getTransactionsSchema = z.object({
  query: z.object({
    emitentId: z.string().transform(Number).optional(),
    emissionId: z.string().transform(Number).optional(),
    holderId: z.string().transform(Number).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  }),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>['body'];