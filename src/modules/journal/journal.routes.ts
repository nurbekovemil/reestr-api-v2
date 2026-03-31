import { Router } from 'express';
import { journalService } from './journal.service';
import { asyncHandler } from '../../utils/async-handler';
import { z } from 'zod';

const router = Router();

const getJournalSchema = z.object({
  params: z.object({
    emitentId: z.string().transform(Number).pipe(z.number().int().positive('ID эмитента должен быть положительным целым числом')),
  }),
  query: z.object({
    changeType: z.enum(['EMITENT_CREATED', 'EMITENT_UPDATED', 'HOLDER_CREATED', 'HOLDER_UPDATED', 'EMISSION_CREATED', 'EMISSION_UPDATED', 'SECURITY_UPDATED']).optional(),
    startDate: z.string().datetime().optional(),
    endDate: z.string().datetime().optional(),
  }).optional(),
});

const getJournalEntrySchema = z.object({
  params: z.object({
    id: z.string().transform(Number).pipe(z.number().int().positive('ID должен быть положительным целым числом')),
  }),
});

/**
 * @swagger
 * /api/journal/{emitentId}:
 *   get:
 *     summary: Получить журнал изменений для эмитента
 *     tags: [Journal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: changeType
 *         schema:
 *           type: string
 *           enum: [EMITENT_CREATED, EMITENT_UPDATED, HOLDER_CREATED, HOLDER_UPDATED, EMISSION_CREATED, EMISSION_UPDATED, SECURITY_UPDATED]
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *     responses:
 *       200:
 *         description: Весь журнал изменений
 */
router.get(
  '/:emitentId',
  asyncHandler(async (req, res) => {
    const { params, query } = getJournalSchema.parse({ params: req.params, query: req.query });
    const emitentId = params.emitentId;

    const options: any = {};
    if (query?.changeType) {
      options.changeType = query.changeType;
    }
    if (query?.startDate && query?.endDate) {
      options.startDate = new Date(query.startDate);
      options.endDate = new Date(query.endDate);
    }

    const journal = await journalService.getJournal(emitentId, options);
    res.json(journal);
  })
);

/**
 * @swagger
 * /api/journal/entry/{id}:
 *   get:
 *     summary: Получить запись журнала по ID
 *     tags: [Journal]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Запись журнала
 */
router.get(
  '/entry/:id',
  asyncHandler(async (req, res) => {
    const { params } = getJournalEntrySchema.parse({ params: req.params });
    const entry = await journalService.getJournalEntry(params.id);
    res.json(entry);
  })
);

export default router;
