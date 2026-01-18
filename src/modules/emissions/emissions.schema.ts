import { z } from 'zod';

export const createEmissionSchema = z.object({
  body: z.object({
    regNumber: z.string().min(1, 'Регистрационный номер обязателен'),
    releaseDate: z.string().datetime().optional(),
    nominal: z.number().positive('Номинал должен быть положительным'),
    startCount: z.number().int().positive('Начальное количество должно быть положительным'),
    typeId: z.number().int().positive('Тип эмиссии обязателен'),
    emitentId: z.number().int().positive('Эмитент обязателен'),
  }),
});

export const updateEmissionSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
  body: createEmissionSchema.shape.body.partial(),
});

export const getEmissionSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
});

export const getEmissionsByEmitentSchema = z.object({
  query: z.object({
    emitentId: z.string().transform(Number).optional(),
  }),
});

export type CreateEmissionInput = z.infer<typeof createEmissionSchema>['body'];
export type UpdateEmissionInput = z.infer<typeof updateEmissionSchema>['body'];