import { z } from 'zod';

const optionalDate = z
  .string()
  .optional()
  .transform((s) => (s ? new Date(s) : undefined));

const periodQuery = z.object({
  startDate: optionalDate,
  endDate: optionalDate,
});

export const getExtractSchema = z.object({
  params: z.object({
    emitentId: z.string().transform(Number).pipe(z.number().int().positive()),
    holderId: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
  query: periodQuery,
});

export const getOwnersSchema = z.object({
  params: z.object({ emitentId: z.string().transform(Number) }),
  query: z.object({
    emissionId: z.string().transform(Number).optional(),
    minPercent: z.string().transform(Number).optional(),
    startDate: optionalDate,
    endDate: optionalDate,
  }),
});

export const getAccountSchema = z.object({
  params: z.object({
    emitentId: z.string().transform(Number),
    holderId: z.string().transform(Number),
  }),
  query: periodQuery,
});

export const getQuarterlySchema = z.object({
  query: z.object({
    year: z.string().transform(Number).optional(),
    quarter: z.string().transform(Number).optional(),
    startDate: optionalDate,
    endDate: optionalDate,
  }),
});

export const getBlockedSecuritiesSchema = z.object({
  params: z.object({ emitentId: z.string().transform(Number) }),
  query: periodQuery,
});

export const getPledgedSecuritiesSchema = z.object({
  params: z.object({ emitentId: z.string().transform(Number) }),
  query: periodQuery,
});

export const getTransferOrderSchema = z.object({
  params: z.object({
    transactionId: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});

// Реестр акционеров (1)
export const getShareholderRegisterSchema = z.object({
  params: z.object({
    emitentId: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
  query: z.object({
    emissionId: z.string().transform(Number).optional(),
    minPercent: z.string().transform(Number).optional(),
    startDate: optionalDate,
    endDate: optionalDate,
  }),
});

// Реестр владельцев именных ЦБ (2)
export const getNominalHoldersRegisterSchema = z.object({
  params: z.object({
    emitentId: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
  query: z.object({
    emissionId: z.string().transform(Number).optional(),
    minPercent: z.string().transform(Number).optional(),
    startDate: optionalDate,
    endDate: optionalDate,
  }),
});

// Реестр владельцев именных по номерам ЦБ (3) — эмиссия обязательна
export const getNominalHoldersByEmissionSchema = z.object({
  params: z.object({
    emitentId: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
  query: z.object({
    emissionId: z.string().transform(Number).pipe(z.number().int().positive()),
    startDate: optionalDate,
    endDate: optionalDate,
  }),
});

export const getJournalSchema = z.object({
  params: z.object({ emitentId: z.string().transform(Number).pipe(z.number().int().positive()) }),
  query: z.object({
    emissionId: z.string().transform(Number).optional(),
    startDate: optionalDate,
    endDate: optionalDate,
  }),
});

export const getDashboardSchema = z.object({
  query: periodQuery,
});

// Список сохранённых выписок из реестра
export const getExtractIssuesSchema = z.object({
  query: z.object({
    emitentId: z.string().transform(Number).optional(),
    holderId: z.string().transform(Number).optional(),
    requestedById: z.string().transform(Number).optional(),
    startDate: optionalDate,
    endDate: optionalDate,
  }),
});

// Одна сохранённая выписка по id
export const getExtractIssueByIdSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});

// Удаление сохранённой выписки по id
export const deleteExtractIssueByIdSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive()),
  }),
});