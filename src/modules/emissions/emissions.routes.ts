import { Router } from 'express';
import { emissionsService } from './emissions.service';
import { validate } from '../../middleware/validate';
import {
  createEmissionSchema,
  updateEmissionSchema,
  getEmissionSchema,
  getEmissionsByEmitentSchema,
} from './emissions.schema';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/emissions:
 *   get:
 *     summary: Получить список эмиссий
 *     tags: [Emissions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: emitentId
 *         schema:
 *           type: integer
 *         description: Фильтр по эмитенту
 *     responses:
 *       200:
 *         description: Список эмиссий
 */
router.get(
  '/',
  validate(getEmissionsByEmitentSchema),
  asyncHandler(async (req, res) => {
    const emitentId = req.query.emitentId as number | undefined;
    const emissions = await emissionsService.findAll(emitentId);
    res.json(emissions);
  })
);

/**
 * @swagger
 * /api/emissions/types:
 *   get:
 *     summary: Получить типы эмиссий
 *     tags: [Emissions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список типов эмиссий
 */
router.get(
  '/types',
  asyncHandler(async (req, res) => {
    const types = await emissionsService.getTypes();
    res.json(types);
  })
);

/**
 * @swagger
 * /api/emissions/{id}:
 *   get:
 *     summary: Получить эмиссию по ID
 *     tags: [Emissions]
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
 *         description: Данные эмиссии
 *       404:
 *         description: Эмиссия не найдена
 */
router.get(
  '/:id',
  validate(getEmissionSchema),
  asyncHandler(async (req, res) => {
    const emission = await emissionsService.findById(req.params.id as number);
    res.json(emission);
  })
);

/**
 * @swagger
 * /api/emissions:
 *   post:
 *     summary: Создать новую эмиссию
 *     tags: [Emissions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - regNumber
 *               - nominal
 *               - startCount
 *               - typeId
 *               - emitentId
 *             properties:
 *               regNumber:
 *                 type: string
 *               nominal:
 *                 type: number
 *               startCount:
 *                 type: integer
 *               typeId:
 *                 type: integer
 *               emitentId:
 *                 type: integer
 *               releaseDate:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Эмиссия создана
 *       400:
 *         description: Ошибка валидации
 */
router.post(
  '/',
  validate(createEmissionSchema),
  asyncHandler(async (req, res) => {
    const emission = await emissionsService.create(req.body);
    res.status(201).json(emission);
  })
);

/**
 * @swagger
 * /api/emissions/{id}:
 *   put:
 *     summary: Обновить эмиссию
 *     tags: [Emissions]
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
 *               regNumber:
 *                 type: string
 *               releaseDate:
 *                 type: string
 *                 format: date-time
 *               nominal:
 *                 type: number
 *               startCount:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Эмиссия обновлена
 *       404:
 *         description: Эмиссия не найдена
 */
router.put(
  '/:id',
  validate(updateEmissionSchema),
  asyncHandler(async (req, res) => {
    const emission = await emissionsService.update(
      req.params.id as number,
      req.body
    );
    res.json(emission);
  })
);

/**
 * @swagger
 * /api/emissions/{id}:
 *   delete:
 *     summary: Удалить эмиссию
 *     tags: [Emissions]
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
 *         description: Эмиссия удалена
 *       400:
 *         description: Невозможно удалить (есть связанные данные)
 *       404:
 *         description: Эмиссия не найдена
 */
router.delete(
  '/:id',
  validate(getEmissionSchema),
  asyncHandler(async (req, res) => {
    await emissionsService.delete(req.params.id as number);
    res.status(204).send();
  })
);

export default router;