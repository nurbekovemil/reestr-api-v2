import { z } from 'zod';

export const createHolderSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Имя обязательно'),
    actualAddress: z.string().optional(),
    legalAddress: z.string().optional(),
    phoneNumber: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
    passportType: z.string().optional(),
    passportNumber: z.string().optional(),
    passportAgency: z.string().optional(),
    inn: z.string().optional(),
    typeId: z.number().int().positive('Тип держателя обязателен'),
    statusId: z.number().int().positive().optional(),
    districtId: z.number().int().positive().optional(),
    holderRole: z.enum(['OWNER', 'NOMINAL', 'MANAGER', 'PLEDGEE']).optional(),
    isNominalHolder: z.boolean().optional(),
    isManager: z.boolean().optional(),
    depositoryId: z.number().int().positive().optional(),
  }),
});

export const updateHolderSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
  body: createHolderSchema.shape.body.partial(),
});

export const getHolderSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
});

export const getHoldersSecuritiesSchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
  query: z.object({
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  }).optional(),
});

export const getHolderBalanceSchema = z.object({
  params: z.object({ id: z.string().transform(Number).pipe(z.number().int().positive()) }),
  query: z.object({
    emitentId: z.string().transform(Number).pipe(z.number().int().positive()).optional(),
  }).optional(),
});

export const getHolderDividendsSchema = z.object({
  params: z.object({ id: z.string().transform(Number).pipe(z.number().int().positive()) }),
  query: z.object({
    emitentId: z.string().transform(Number).pipe(z.number().int().positive()).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  }).optional(),
});

export type CreateHolderInput = z.infer<typeof createHolderSchema>['body'];
export type UpdateHolderInput = z.infer<typeof updateHolderSchema>['body'];