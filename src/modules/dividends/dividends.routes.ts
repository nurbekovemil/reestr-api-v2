import { Router } from 'express';
import { dividendsService } from './dividends.service';
import { validate } from '../../middleware/validate';
import {
  createDividendSchema,
  getDividendsSchema,
  getDividendSchema,
} from './dividends.schema';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/dividends:
 *   get:
 *     summary: Получить список дивидендов
 *     tags: [Dividends]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: emitentId
 *         schema:
 *           type: integer
 *         description: Фильтр по эмитенту
 *       - in: query
 *         name: holderId
 *         schema:
 *           type: integer
 *         description: Фильтр по держателю — только дивиденды, по которым есть начисление этому держателю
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
 *         description: Список всех дивидендов
 */
router.get(
  '/',
  validate(getDividendsSchema),
  asyncHandler(async (req, res) => {
    const query = req.query as any;
    const filters = {
      emitentId: query.emitentId ? parseInt(query.emitentId as string, 10) : undefined,
      holderId: query.holderId ? parseInt(query.holderId as string, 10) : undefined,
      startDate: query.startDate ? new Date(query.startDate as string) : undefined,
      endDate: query.endDate ? new Date(query.endDate as string) : undefined,
    };
    const dividends = await dividendsService.findAll(filters);
    res.json(dividends);
  })
);

/**
 * @swagger
 * /api/dividends/{id}:
 *   get:
 *     summary: Получить дивиденды по ID с транзакциями
 *     tags: [Dividends]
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
 *         description: Данные дивидендов с транзакциями
 *       404:
 *         description: Дивиденды не найдены
 */
router.get(
  '/:id',
  validate(getDividendSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const dividend = await dividendsService.findById(id);
    res.json(dividend);
  })
);

/**
 * @swagger
 * /api/dividends:
 *   post:
 *     summary: Начислить дивиденды
 *     tags: [Dividends]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - withTax
 *               - emitentId
 *               - emissionTypeId
 *               - holderTypeId
 *               - sharePrice
 *               - monthYear
 *               - dateCloseReestr
 *             properties:
 *               title:
 *                 type: string
 *               withTax:
 *                 type: boolean
 *               emitentId:
 *                 type: integer
 *               emissionTypeId:
 *                 type: integer
 *               holderTypeId:
 *                 type: integer
 *               districtId:
 *                 type: integer
 *               sharePrice:
 *                 type: number
 *               percent:
 *                 type: number
 *               monthYear:
 *                 type: string
 *               dateCloseReestr:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Дивиденды начислены
 *       400:
 *         description: Ошибка валидации
 */
router.post(
  '/',
  validate(createDividendSchema),
  asyncHandler(async (req: import('../../middleware/auth').AuthRequest, res) => {
    const result = await dividendsService.create(req.body, req.user?.id);
    res.status(201).json(result);
  })
);

export default router;