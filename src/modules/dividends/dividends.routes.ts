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
 *         description: Список дивидендов
 */
router.get(
  '/',
  validate(getDividendsSchema),
  asyncHandler(async (req, res) => {
    const query = req.query as any;
    const filters = {
      emitentId: query.emitentId,
      startDate: query.startDate ? new Date(query.startDate) : undefined,
      endDate: query.endDate ? new Date(query.endDate) : undefined,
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
    const dividend = await dividendsService.findById(
      req.params.id as number
    );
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
 *               - type
 *               - emitentId
 *               - emissionTypeId
 *               - holderTypeId
 *               - sharePrice
 *               - monthYear
 *               - dateCloseReestr
 *             properties:
 *               title:
 *                 type: string
 *               type:
 *                 type: integer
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
  asyncHandler(async (req, res) => {
    const result = await dividendsService.create(req.body);
    res.status(201).json(result);
  })
);

export default router;