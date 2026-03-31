import { z } from 'zod';

export const createDividendSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Название обязательно'),
    withTax: z.boolean({ required_error: 'Тип дивиденда обязателен' }),
    emitentId: z.number().int().positive('Эмитент обязателен'),
    emissionTypeId: z.number().int().positive('Тип эмиссии обязателен'),
    holderTypeId: z.number().int().positive().optional(),
    districtId: z.number().int().positive().optional(),
    sharePrice: z.number().positive('Цена акции должна быть положительной'),
    percent: z.number().nonnegative().optional(),
    monthYear: z.string().min(1, 'Месяц/год обязателен'),
    dateCloseReestr: z.string().datetime('Неверный формат даты закрытия реестра'),
  }),
});

export const getDividendsSchema = z.object({
  query: z.object({
    emitentId: z.string().transform(Number).optional(),
    holderId: z.string().transform(Number).pipe(z.number().int().positive()).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  }),
});

export const getDividendSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
});

export type CreateDividendInput = z.infer<typeof createDividendSchema>['body'];