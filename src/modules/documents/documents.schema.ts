import { z } from 'zod';

export const createDocumentSchema = z.object({
  body: z.object({
    emitentId: z.number().int().positive('Эмитент обязателен'),
    documentName: z.string().min(1, 'Наименование документа обязательно'),
    receivedDate: z.string().datetime().optional(),
    fromHolderId: z
      .preprocess(
        (v) => (v === 0 || v === '' ? null : v),
        z.union([z.number().int().positive(), z.null()]).optional()
      ),
    content: z.string().optional(),
  }),
});

export const updateDocumentSchema = z.object({
  body: z.object({
    status: z.enum(['PENDING', 'PROCESSED', 'REJECTED']).optional(),
    processedDate: z.string().datetime().optional(),
    outgoingNumber: z.string().optional(),
    processedBy: z.string().optional(),
  }),
});

export const getDocumentSchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive('ID должен быть положительным целым числом')),
  }),
});

export const getDocumentsSchema = z.object({
  query: z.object({
    emitentId: z.string().transform(Number).pipe(z.number().int().positive()).optional(),
    status: z.enum(['PENDING', 'PROCESSED', 'REJECTED']).optional(),
    fromHolderId: z.string().transform(Number).pipe(z.number().int().positive()).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  }),
});

export type CreateDocumentInput = z.infer<typeof createDocumentSchema>['body'];
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>['body'];
