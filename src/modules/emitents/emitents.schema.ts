import { z } from 'zod';

export const createEmitentSchema = z.object({
  body: z.object({
    fullName: z.string().min(1, 'Полное наименование обязательно'),
    shortName: z.string().optional(),
    directorCompany: z.string().optional(),
    legalAddress: z.string().optional(),
    postalAddress: z.string().optional(),
    phoneNumber: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
    bankName: z.string().optional(),
    bankAccount: z.string().optional(),
    idNumber: z.string().optional(),
    capital: z.number().optional(),
    contractDate: z.string().datetime().optional(),
  }),
});

export const updateEmitentSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
  body: createEmitentSchema.shape.body.partial(),
});

export const getEmitentSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
});

export type CreateEmitentInput = z.infer<typeof createEmitentSchema>['body'];
export type UpdateEmitentInput = z.infer<typeof updateEmitentSchema>['body'];