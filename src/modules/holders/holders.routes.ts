import { Router } from 'express';
import { holdersService } from './holders.service';
import { validate } from '../../middleware/validate';
import {
  createHolderSchema,
  updateHolderSchema,
  getHolderSchema,
  getHoldersSecuritiesSchema,
  getHolderBalanceSchema,
  getHolderDividendsSchema,
} from './holders.schema';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';
import { z } from 'zod';
import { dividendsService } from '../dividends/dividends.service';

const router = Router();

router.use(authMiddleware);

// CRUD держателей
/**
 * @swagger
 * /api/holders:
 *   get:
 *     summary: Получить список держателей
 *     description: Возвращает список всех держателей, включая обычных владельцев, номинальных держателей и управляющих
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: holderRole
 *         schema:
 *           type: string
 *           enum: [OWNER, NOMINAL, MANAGER, PLEDGEE]
 *         description: Фильтр по роли держателя
 *       - in: query
 *         name: isNominalHolder
 *         schema:
 *           type: boolean
 *         description: Фильтр по номинальным держателям
 *       - in: query
 *         name: isManager
 *         schema:
 *           type: boolean
 *         description: Фильтр по управляющим
 *     responses:
 *       200:
 *         description: Список всех держателей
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
    const holders = await holdersService.findAll(req.query as any);
    res.json(holders);
  })
);

// Справочник: Типы держателей (должны быть ДО /:id)
/**
 * @swagger
 * /api/holders/types:
 *   get:
 *     summary: Получить типы держателей
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список типов держателей
 */
router.get(
  '/types',
  asyncHandler(async (req, res) => {
    const types = await holdersService.getTypes();
    res.json(types);
  })
);

/**
 * @swagger
 * /api/holders/types:
 *   post:
 *     summary: Создать тип держателя
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: Тип создан
 */
router.post(
  '/types',
  validate(
    z.object({
      body: z.object({ name: z.string().min(1) }),
    })
  ),
  asyncHandler(async (req, res) => {
    const type = await holdersService.createType(req.body.name);
    res.status(201).json(type);
  })
);

// Справочник: Статусы держателей
/**
 * @swagger
 * /api/holders/statuses:
 *   get:
 *     summary: Получить статусы держателей
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список статусов держателей
 */
router.get(
  '/statuses',
  asyncHandler(async (req, res) => {
    const statuses = await holdersService.getStatuses();
    res.json(statuses);
  })
);

/**
 * @swagger
 * /api/holders/statuses:
 *   post:
 *     summary: Создать статус держателя
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: Статус создан
 */
router.post(
  '/statuses',
  validate(
    z.object({
      body: z.object({ name: z.string().min(1) }),
    })
  ),
  asyncHandler(async (req, res) => {
    const status = await holdersService.createStatus(req.body.name);
    res.status(201).json(status);
  })
);

// Справочник: Регионы
/**
 * @swagger
 * /api/holders/districts:
 *   get:
 *     summary: Получить регионы
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список регионов
 */
router.get(
  '/districts',
  asyncHandler(async (req, res) => {
    const districts = await holdersService.getDistricts();
    res.json(districts);
  })
);

/**
 * @swagger
 * /api/holders/districts:
 *   post:
 *     summary: Создать регион
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       201:
 *         description: Регион создан
 */
router.post(
  '/districts',
  validate(
    z.object({
      body: z.object({ name: z.string().min(1) }),
    })
  ),
  asyncHandler(async (req, res) => {
    const district = await holdersService.createDistrict(req.body.name);
    res.status(201).json(district);
  })
);

/**
 * @swagger
 * /api/holders/{id}:
 *   get:
 *     summary: Получить держателя по ID
 *     tags: [Holders]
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
 *         description: Данные держателя
 *       404:
 *         description: Держатель не найден
 */
router.get(
  '/:id',
  validate(getHolderSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const holder = await holdersService.findById(id);
    res.json(holder);
  })
);

/**
 * @swagger
 * /api/holders:
 *   post:
 *     summary: Создать нового держателя
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - typeId
 *             properties:
 *               name:
 *                 type: string
 *               actualAddress:
 *                 type: string
 *               legalAddress:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *               email:
 *                 type: string
 *               passportType:
 *                 type: string
 *               passportNumber:
 *                 type: string
 *               passportAgency:
 *                 type: string
 *               inn:
 *                 type: string
 *               typeId:
 *                 type: integer
 *               statusId:
 *                 type: integer
 *               districtId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Держатель создан
 *       400:
 *         description: Ошибка валидации
 */
router.post(
  '/',
  validate(createHolderSchema),
  asyncHandler(async (req: import('../../middleware/auth').AuthRequest, res) => {
    const holder = await holdersService.create(req.body, req.user?.id);
    res.status(201).json(holder);
  })
);

/**
 * @swagger
 * /api/holders/{id}:
 *   put:
 *     summary: Обновить держателя
 *     tags: [Holders]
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
 *               name:
 *                 type: string
 *               actualAddress:
 *                 type: string
 *               legalAddress:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *               email:
 *                 type: string
 *               passportType:
 *                 type: string
 *               passportNumber:
 *                 type: string
 *               passportAgency:
 *                 type: string
 *               inn:
 *                 type: string
 *               typeId:
 *                 type: integer
 *               statusId:
 *                 type: integer
 *               districtId:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Держатель обновлен
 *       404:
 *         description: Держатель не найден
 */
router.put(
  '/:id',
  validate(updateHolderSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const holder = await holdersService.update(id, req.body, (req as import('../../middleware/auth').AuthRequest).user?.id);
    res.json(holder);
  })
);


/**
 * @swagger
 * /api/holders/{id}/balance:
 *   get:
 *     summary: Получить баланс держателя
 *     description: По каждой позиции (эмитент/эмиссия) — всего, заблокировано, в залоге, доступно. Опционально фильтр по эмитенту.
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID держателя
 *       - in: query
 *         name: emitentId
 *         schema:
 *           type: integer
 *         description: Фильтр по эмитенту (только позиции этого эмитента)
 *     responses:
 *       200:
 *         description: Баланс по позициям и сводка
 *       404:
 *         description: Держатель не найден
 */
router.get(
  '/:id/balance',
  validate(getHolderBalanceSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const emitentId = req.query.emitentId
      ? parseInt(req.query.emitentId as string, 10)
      : undefined;
    const balance = await holdersService.getBalance(id, { emitentId });
    res.json(balance);
  })
);

/**
 * @swagger
 * /api/holders/{id}/dividends:
 *   get:
 *     summary: Получить список дивидендов держателя
 *     description: Дивиденды, по которым у держателя есть начисление (транзакция). Опционально — фильтр по эмитенту, датам.
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID держателя
 *       - in: query
 *         name: emitentId
 *         schema:
 *           type: integer
 *         description: Фильтр по эмитенту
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
 *         description: Список всех дивидендов (в каждом — транзакция этого держателя)
 *       404:
 *         description: Держатель не найден
 */
router.get(
  '/:id/dividends',
  validate(getHolderDividendsSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    await holdersService.findById(id);
    const filters = {
      holderId: id,
      emitentId: req.query.emitentId
        ? parseInt(req.query.emitentId as string, 10)
        : undefined,
      startDate: req.query.startDate
        ? new Date(req.query.startDate as string)
        : undefined,
      endDate: req.query.endDate
        ? new Date(req.query.endDate as string)
        : undefined,
    };
    const dividends = await dividendsService.findAll(filters);
    res.json(dividends);
  })
);

/**
 * @swagger
 * /api/holders/{id}/securities:
 *   get:
 *     summary: Получить ценные бумаги держателя
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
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
 *         description: Список ценных бумаг держателя
 */
router.get(
  '/:id/securities',
  validate(getHoldersSecuritiesSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const filters =
      req.query.startDate && req.query.endDate
        ? {
            startDate: new Date(req.query.startDate as string),
            endDate: new Date(req.query.endDate as string),
          }
        : undefined;

    const securities = await holdersService.getSecurities(id, filters);
    res.json(securities);
  })
);

/**
 * @swagger
 * /api/holders/types/{id}:
 *   put:
 *     summary: Обновить тип держателя
 *     tags: [Holders]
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
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       200:
 *         description: Тип обновлен
 */
router.put(
  '/types/:id',
  validate(
    z.object({
      params: z.object({ id: z.string().transform(Number) }),
      body: z.object({ name: z.string().min(1) }),
    })
  ),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const type = await holdersService.updateType(id, req.body.name);
    res.json(type);
  })
);


/**
 * @swagger
 * /api/holders/statuses/{id}:
 *   put:
 *     summary: Обновить статус держателя
 *     tags: [Holders]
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
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       200:
 *         description: Статус обновлен
 */
router.put(
  '/statuses/:id',
  validate(
    z.object({
      params: z.object({ id: z.string().transform(Number) }),
      body: z.object({ name: z.string().min(1) }),
    })
  ),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const status = await holdersService.updateStatus(id, req.body.name);
    res.json(status);
  })
);


/**
 * @swagger
 * /api/holders/districts/{id}:
 *   put:
 *     summary: Обновить регион
 *     tags: [Holders]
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
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       200:
 *         description: Регион обновлен
 */
router.put(
  '/districts/:id',
  validate(
    z.object({
      params: z.object({ id: z.string().transform(Number) }),
      body: z.object({ name: z.string().min(1) }),
    })
  ),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const district = await holdersService.updateDistrict(id, req.body.name);
    res.json(district);
  })
);


export default router;