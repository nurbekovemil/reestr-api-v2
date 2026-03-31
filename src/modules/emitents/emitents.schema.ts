import { z } from 'zod';

export const createEmitentSchema = z.object({
  body: z.object({
    fullName: z.string().min(1, 'Полное наименование обязательно'),
    shortName: z.string().nullish(),
    directorCompany: z.string().nullish(),
    legalAddress: z.string().nullish(),
    postalAddress: z.string().nullish(),
    phoneNumber: z.string().nullish(),
    email: z.union([z.string().email(), z.literal('')]).nullish(),
    bankName: z.string().nullish(),
    bankAccount: z.string().nullish(),
    idNumber: z.string().nullish(),
    capital: z.number().nullish(),
    contractDate: z.string().datetime().nullish(),
  }),
});

export const updateEmitentSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
  body: createEmitentSchema.shape.body.partial(),
});

export const getEmitentSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
});

export const getEmitentHoldersSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
});

export const getEmitentAnalyticsSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
  query: z.object({
    startDate: z.string().datetime({ offset: true }).optional(),
    endDate: z.string().datetime({ offset: true }).optional(),
  }),
});

export const getGlobalAnalyticsSchema = z.object({
  query: z.object({
    startDate: z.string().datetime({ offset: true }).optional(),
    endDate: z.string().datetime({ offset: true }).optional(),
  }),
});

export type CreateEmitentInput = z.infer<typeof createEmitentSchema>['body'];
export type UpdateEmitentInput = z.infer<typeof updateEmitentSchema>['body'];
export type GetEmitentAnalyticsInput = z.infer<typeof getEmitentAnalyticsSchema>;