import { Router } from 'express';
import { securitiesService } from './securities.service';
import { validate } from '../../middleware/validate';
import {
  getSecuritiesSchema,
  getSecuritySchema,
} from './securities.schema';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/securities:
 *   get:
 *     summary: Получить список ценных бумаг
 *     tags: [Securities]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: holderId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: emitentId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: emissionId
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Список всех ценных бумаг
 */
router.get(
  '/',
  validate(getSecuritiesSchema),
  asyncHandler(async (req, res) => {
    const securities = await securitiesService.findAll(req.query as any);
    res.json(securities);
  })
);

/**
 * @swagger
 * /api/securities/{id}:
 *   get:
 *     summary: Получить ценную бумагу по ID с балансом
 *     tags: [Securities]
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
 *         description: Данные ценной бумаги с балансом
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                 quantity:
 *                   type: integer
 *                 balance:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     blocked:
 *                       type: integer
 *                     pledged:
 *                       type: integer
 *                     available:
 *                       type: integer
 */
router.get(
  '/:id',
  validate(getSecuritySchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const security = await securitiesService.findById(id);
    res.json(security);
  })
);

export default router;