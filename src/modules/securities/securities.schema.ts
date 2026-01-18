import { z } from 'zod';

export const getSecuritiesSchema = z.object({
  query: z.object({
    holderId: z.string().transform(Number).optional(),
    emitentId: z.string().transform(Number).optional(),
    emissionId: z.string().transform(Number).optional(),
  }),
});

export const getSecuritySchema = z.object({
  params: z.object({ id: z.string().transform(Number) }),
});

export type SecurityQuery = z.infer<typeof getSecuritiesSchema>['query'];