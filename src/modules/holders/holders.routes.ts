import { Router } from 'express';
import { holdersService } from './holders.service';
import { validate } from '../../middleware/validate';
import {
  createHolderSchema,
  updateHolderSchema,
  getHolderSchema,
  getHoldersSecuritiesSchema,
} from './holders.schema';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';
import { z } from 'zod';

const router = Router();

router.use(authMiddleware);

// CRUD держателей
/**
 * @swagger
 * /api/holders:
 *   get:
 *     summary: Получить список держателей
 *     tags: [Holders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список держателей
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const holders = await holdersService.findAll();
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
  asyncHandler(async (req, res) => {
    const holder = await holdersService.create(req.body);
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
    const holder = await holdersService.update(
      req.params.id as number,
      req.body
    );
    res.json(holder);
  })
);

/**
 * @swagger
 * /api/holders/{id}:
 *   delete:
 *     summary: Удалить держателя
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
 *       204:
 *         description: Держатель удален
 *       400:
 *         description: Невозможно удалить (есть связанные данные)
 *       404:
 *         description: Держатель не найден
 */
router.delete(
  '/:id',
  validate(getHolderSchema),
  asyncHandler(async (req, res) => {
    await holdersService.delete(req.params.id as number);
    res.status(204).send();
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
    const filters =
      req.query.startDate && req.query.endDate
        ? {
            startDate: new Date(req.query.startDate as string),
            endDate: new Date(req.query.endDate as string),
          }
        : undefined;

    const securities = await holdersService.getSecurities(
      req.params.id as number,
      filters
    );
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
    const type = await holdersService.updateType(
      req.params.id as number,
      req.body.name
    );
    res.json(type);
  })
);

/**
 * @swagger
 * /api/holders/types/{id}:
 *   delete:
 *     summary: Удалить тип держателя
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
 *       204:
 *         description: Тип удален
 */
router.delete(
  '/types/:id',
  validate(
    z.object({
      params: z.object({ id: z.string().transform(Number) }),
    })
  ),
  asyncHandler(async (req, res) => {
    await holdersService.deleteType(req.params.id as number);
    res.status(204).send();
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
    const status = await holdersService.updateStatus(
      req.params.id as number,
      req.body.name
    );
    res.json(status);
  })
);

/**
 * @swagger
 * /api/holders/statuses/{id}:
 *   delete:
 *     summary: Удалить статус держателя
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
 *       204:
 *         description: Статус удален
 */
router.delete(
  '/statuses/:id',
  validate(
    z.object({
      params: z.object({ id: z.string().transform(Number) }),
    })
  ),
  asyncHandler(async (req, res) => {
    await holdersService.deleteStatus(req.params.id as number);
    res.status(204).send();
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
    const district = await holdersService.updateDistrict(
      req.params.id as number,
      req.body.name
    );
    res.json(district);
  })
);

/**
 * @swagger
 * /api/holders/districts/{id}:
 *   delete:
 *     summary: Удалить регион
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
 *       204:
 *         description: Регион удален
 */
router.delete(
  '/districts/:id',
  validate(
    z.object({
      params: z.object({ id: z.string().transform(Number) }),
    })
  ),
  asyncHandler(async (req, res) => {
    await holdersService.deleteDistrict(req.params.id as number);
    res.status(204).send();
  })
);

export default router;