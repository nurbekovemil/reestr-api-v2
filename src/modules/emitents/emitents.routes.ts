import { Router } from 'express';
import { emitentsService } from './emitents.service';
import { validate } from '../../middleware/validate';
import {
  createEmitentSchema,
  updateEmitentSchema,
  getEmitentSchema,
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
 *         description: Список эмитентов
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
    const emitent = await emitentsService.findById(req.params.id as number);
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
  asyncHandler(async (req, res) => {
    const emitent = await emitentsService.create(req.body);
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
  asyncHandler(async (req, res) => {
    const emitent = await emitentsService.update(
      req.params.id as number,
      req.body
    );
    res.json(emitent);
  })
);

/**
 * @swagger
 * /api/emitents/{id}:
 *   delete:
 *     summary: Удалить эмитента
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
 *       204:
 *         description: Эмитент удален
 *       400:
 *         description: Невозможно удалить (есть связанные данные)
 *       404:
 *         description: Эмитент не найден
 */
router.delete(
  '/:id',
  validate(getEmitentSchema),
  asyncHandler(async (req, res) => {
    await emitentsService.delete(req.params.id as number);
    res.status(204).send();
  })
);

export default router;