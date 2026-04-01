import { Router } from 'express';
import { documentsService } from './documents.service';
import { validate } from '../../middleware/validate';
import {
  createDocumentSchema,
  updateDocumentSchema,
  getDocumentSchema,
  getDocumentsSchema,
} from './documents.schema';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';
import { getAllDocumentStatuses } from './document-statuses';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/documents/incoming/statuses:
 *   get:
 *     summary: Получить список статусов документов
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список статусов документов
 */
router.get(
  '/statuses',
  asyncHandler(async (req, res) => {
    const statuses = getAllDocumentStatuses();
    res.json(statuses);
  })
);

/**
 * @swagger
 * /api/documents/incoming:
 *   get:
 *     summary: Получить список документов
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: emitentId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, PROCESSED, REJECTED]
 *       - in: query
 *         name: fromHolderId
 *         schema:
 *           type: integer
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
 *         description: Список документов
 */
router.get(
  '/',
  validate(getDocumentsSchema),
  asyncHandler(async (req, res) => {
    const query: any = {};
    if (req.query.emitentId) query.emitentId = req.query.emitentId;
    if (req.query.status) query.status = req.query.status;
    if (req.query.fromHolderId) query.fromHolderId = req.query.fromHolderId;
    if (req.query.startDate && req.query.endDate) {
      query.startDate = new Date(req.query.startDate as string);
      query.endDate = new Date(req.query.endDate as string);
    }
    const documents = await documentsService.findAll(query);
    res.json(documents);
  })
);

/**
 * @swagger
 * /api/documents/incoming/{id}:
 *   get:
 *     summary: Получить документ по ID
 *     tags: [Documents]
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
 *         description: Документ
 *       404:
 *         description: Документ не найден
 */
router.get(
  '/:id',
  validate(getDocumentSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const document = await documentsService.findById(id);
    res.json(document);
  })
);

/**
 * @swagger
 * /api/documents/incoming:
 *   post:
 *     summary: Создать документ
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - emitentId
 *               - documentName
 *             properties:
 *               emitentId:
 *                 type: integer
 *                 minimum: 1
 *               documentName:
 *                 type: string
 *               receivedDate:
 *                 type: string
 *                 format: date-time
 *               fromHolderId:
 *                 type: integer
 *                 nullable: true
 *               content:
 *                 type: string
 *             example:
 *               emitentId: 111
 *               documentName: "Входящее заявление"
 *               receivedDate: "2026-03-31T10:52:12.765Z"
 *               fromHolderId: null
 *               content: "Текст документа"
 *     responses:
 *       201:
 *         description: Документ создан
 *       400:
 *         description: Ошибка валидации
 */
router.post(
  '/',
  validate(createDocumentSchema),
  asyncHandler(async (req: import('../../middleware/auth').AuthRequest, res) => {
    const document = await documentsService.create(req.body, req.user?.id);
    res.status(201).json(document);
  })
);

/**
 * @swagger
 * /api/documents/incoming/{id}:
 *   put:
 *     summary: Обновить документ
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, PROCESSED, REJECTED]
 *               processedDate:
 *                 type: string
 *                 format: date-time
 *               outgoingNumber:
 *                 type: string
 *               processedBy:
 *                 type: string
 *     responses:
 *       200:
 *         description: Документ обновлен
 *       404:
 *         description: Документ не найден
 */
router.put(
  '/:id',
  validate(getDocumentSchema),
  validate(updateDocumentSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const document = await documentsService.update(id, req.body);
    res.json(document);
  })
);

export default router;
