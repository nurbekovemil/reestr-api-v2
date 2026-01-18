import { z } from 'zod';

export const getExtractSchema = z.object({
  params: z.object({ emitentId: z.string().transform(Number) }),
  query: z.object({
    emissionTypeId: z.string().transform(Number).optional(),
    emissionId: z.string().transform(Number).optional(),
    minPercent: z.string().transform(Number).optional(),
  }),
});

export const getOwnersSchema = z.object({
  params: z.object({ emitentId: z.string().transform(Number) }),
  query: z.object({
    emissionId: z.string().transform(Number).optional(),
    minPercent: z.string().transform(Number).optional(),
  }),
});

export const getAccountSchema = z.object({
  params: z.object({
    emitentId: z.string().transform(Number),
    holderId: z.string().transform(Number),
  }),
});

export const getQuarterlySchema = z.object({
  query: z.object({
    year: z.string().transform(Number).optional(),
    quarter: z.string().transform(Number).optional(),
  }),
});

export const getBlockedSecuritiesSchema = z.object({
  params: z.object({ emitentId: z.string().transform(Number) }),
});

export const getPledgedSecuritiesSchema = z.object({
  params: z.object({ emitentId: z.string().transform(Number) }),
});