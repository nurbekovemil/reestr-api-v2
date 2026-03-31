import { Router } from 'express';
import { emitentsService } from './emitents.service';
import { validate } from '../../middleware/validate';
import {
  createEmitentSchema,
  updateEmitentSchema,
  getEmitentSchema,
  getEmitentHoldersSchema,
  getEmitentAnalyticsSchema,
  getGlobalAnalyticsSchema,
} from './emitents.schema';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';

const router = Router();

// Все routes требуют авторизации
router.use(authMiddleware);

/**
 * @swagger
 * /api/emitents:
 *   get:
 *     summary: Получить список эмитентов
 *     tags: [Emitents]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список всех эмитентов
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const emitents = await emitentsService.findAll();
    res.json(emitents);
  })
);

/**
 * @swagger
 * /api/emitents/analytics:
 *   get:
 *     summary: Общая аналитика по всем эмитентам
 *     tags: [Emitents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date-time }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date-time }
 *     responses:
 *       200:
 *         description: Сводная аналитика по всем эмитентам
 */
router.get(
  '/analytics',
  validate(getGlobalAnalyticsSchema),
  asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
    const options =
      startDate && endDate
        ? { startDate: new Date(startDate), endDate: new Date(endDate) }
        : undefined;
    const data = await emitentsService.getGlobalAnalytics(options);
    res.json(data);
  })
);

/**
 * @swagger
 * /api/emitents/{id}/holders:
 *   get:
 *     summary: Список держателей эмитента (баланс, залог, принято в залог, блокировка)
 *     tags: [Emitents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID эмитента
 *     responses:
 *       200:
 *         description: Список всех держателей с данными по балансу, залогу, блокировке и позициям по эмиссиям
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id: { type: integer }
 *                   name: { type: string }
 *                   type: {}
 *                   status: {}
 *                   balance:
 *                     type: object
 *                     properties:
 *                       total: { type: integer }
 *                       blocked: { type: integer }
 *                       pledged: { type: integer }
 *                       pledgedReceived: { type: integer, description: "Принято в залог" }
 *                       available: { type: integer }
 *                   positions: { type: array }
 *       404:
 *         description: Эмитент не найден
 */
router.get(
  '/:id/holders',
  validate(getEmitentHoldersSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const holders = await emitentsService.getHolders(id);
    res.json(holders);
  })
);

/**
 * @swagger
 * /api/emitents/{id}/analytics:
 *   get:
 *     summary: Аналитика по эмитенту
 *     tags: [Emitents]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID эмитента
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Начало периода (ISO 8601, опционально)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Конец периода (ISO 8601, опционально)
 *     responses:
 *       200:
 *         description: Сводная аналитика по эмитенту
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 holdersCount: { type: integer, description: "Число акционеров" }
 *                 emissionsCount: { type: integer, description: "Число эмиссий" }
 *                 transactionsCount: { type: integer, description: "Общее число операций" }
 *                 securitiesTotalQuantity: { type: integer, description: "Всего ЦБ в реестре" }
 *                 blockedQuantity: { type: integer, description: "Заблокировано ЦБ" }
 *                 pledgedQuantity: { type: integer, description: "В залоге ЦБ (выдано)" }
 *                 operationsByType:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       operationId: { type: integer }
 *                       code: { type: string }
 *                       name: { type: string }
 *                       count: { type: integer }
 *                 dividendsCount: { type: integer }
 *                 dividendsTotalAmount: { type: number }
 *                 incomingDocuments:
 *                   type: object
 *                   properties:
 *                     pending: { type: integer }
 *                     processed: { type: integer }
 *                     rejected: { type: integer }
 *                     total: { type: integer }
 *                 journalEntriesCount: { type: integer }
 *                 registryExtractsCount: { type: integer }
 *                 holdersByType:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       typeId: { type: integer }
 *                       name: { type: string }
 *                       count: { type: integer }
 *                       percent: { type: number }
 *                 topHolders:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       holderId: { type: integer }
 *                       name: { type: string }
 *                       totalQuantity: { type: integer }
 *                       percent: { type: number }
 *                 period:
 *                   type: object
 *                   description: "Присутствует только при передаче startDate и endDate"
 *                   properties:
 *                     startDate: { type: string, format: date-time }
 *                     endDate: { type: string, format: date-time }
 *                     transactionsInPeriod: { type: integer }
 *                     newHoldersInPeriod: { type: integer }
 *       404:
 *         description: Эмитент не найден
 */
router.get(
  '/:id/analytics',
  validate(getEmitentAnalyticsSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };
    const options =
      startDate && endDate
        ? { startDate: new Date(startDate), endDate: new Date(endDate) }
        : undefined;
    const data = await emitentsService.getAnalytics(id, options);
    res.json(data);
  })
);

/**
 * @swagger
 * /api/emitents/{id}:
 *   get:
 *     summary: Получить эмитента по ID
 *     tags: [Emitents]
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
 *         description: Данные эмитента
 *       404:
 *         description: Эмитент не найден
 */
router.get(
  '/:id',
  validate(getEmitentSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const emitent = await emitentsService.findById(id);
    res.json(emitent);
  })
);

/**
 * @swagger
 * /api/emitents:
 *   post:
 *     summary: Создать нового эмитента
 *     tags: [Emitents]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fullName
 *             properties:
 *               fullName:
 *                 type: string
 *               shortName:
 *                 type: string
 *               directorCompany:
 *                 type: string
 *               legalAddress:
 *                 type: string
 *               postalAddress:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *               email:
 *                 type: string
 *               bankName:
 *                 type: string
 *               bankAccount:
 *                 type: string
 *               idNumber:
 *                 type: string
 *               capital:
 *                 type: number
 *               contractDate:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Эмитент создан
 *       400:
 *         description: Ошибка валидации
 */
router.post(
  '/',
  validate(createEmitentSchema),
  asyncHandler(async (req: import('../../middleware/auth').AuthRequest, res) => {
    const createdById = req.user?.id;
    const emitent = await emitentsService.create(req.body, createdById);
    res.status(201).json(emitent);
  })
);

/**
 * @swagger
 * /api/emitents/{id}:
 *   put:
 *     summary: Обновить эмитента
 *     tags: [Emitents]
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
 *               fullName:
 *                 type: string
 *               shortName:
 *                 type: string
 *               directorCompany:
 *                 type: string
 *               legalAddress:
 *                 type: string
 *               postalAddress:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *               email:
 *                 type: string
 *               bankName:
 *                 type: string
 *               bankAccount:
 *                 type: string
 *               idNumber:
 *                 type: string
 *               capital:
 *                 type: number
 *               contractDate:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: Эмитент обновлен
 *       404:
 *         description: Эмитент не найден
 */
router.put(
  '/:id',
  validate(updateEmitentSchema),
  asyncHandler(async (req: import('../../middleware/auth').AuthRequest, res) => {
    const id = parseInt(req.params.id, 10);
    const emitent = await emitentsService.update(id, req.body, req.user?.id);
    res.json(emitent);
  })
);

export default router;