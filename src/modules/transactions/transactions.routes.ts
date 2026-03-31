import { Router } from 'express';
import { transactionsService } from './transactions.service';
import { validate } from '../../middleware/validate';
import {
  createTransactionSchema,
  getTransactionSchema,
  getTransactionsSchema,
} from './transactions.schema';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/transactions/operations:
 *   get:
 *     summary: Получить список типов операций
 *     description: |
 *       Возвращает список всех доступных типов операций с ценными бумагами.
 *       
 *       Группы операций:
 *       - **transfer** - Операции передачи (купля-продажа, дарение, наследство, передача в номинальное держание, доверительное управление и т.д.)
 *       - **blocking** - Операции блокировки (блокирование, арест, снятие блокировки/ареста)
 *       - **pledge** - Операции залога (залог, снятие залога)
 *       - **emission** - Операции эмиссии (первичный ввод, эмиссия, размещение эмиссии)
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список типов операций
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                   code:
 *                     type: string
 *                     description: Код операции (SALE, DONATION, LOCKING, PLEDGE и т.д.)
 *                   name:
 *                     type: string
 *                     description: Название операции на русском языке
 *                   group:
 *                     type: string
 *                     description: Группа операции (transfer, blocking, pledge, emission)
 */
router.get(
  '/operations',
  asyncHandler(async (req, res) => {
    const operations = await transactionsService.getOperations();
    res.json(operations);
  })
);

/**
 * @swagger
 * /api/transactions:
 *   get:
 *     summary: Получить список транзакций
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: emitentId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: emissionId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: holderId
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
 *         description: Список всех транзакций
 */
router.get(
  '/',
  validate(getTransactionsSchema),
  asyncHandler(async (req, res) => {
    const query = req.query as any;
    const filters = {
      emitentId: query.emitentId ? parseInt(query.emitentId as string, 10) : undefined,
      emissionId: query.emissionId ? parseInt(query.emissionId as string, 10) : undefined,
      holderId: query.holderId ? parseInt(query.holderId as string, 10) : undefined,
      startDate: query.startDate ? new Date(query.startDate as string) : undefined,
      endDate: query.endDate ? new Date(query.endDate as string) : undefined,
    };
    const transactions = await transactionsService.findAll(filters);
    res.json(transactions);
  })
);

/**
 * @swagger
 * /api/transactions/{id}:
 *   get:
 *     summary: Получить транзакцию по ID
 *     tags: [Transactions]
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
 *         description: Данные транзакции
 *       404:
 *         description: Транзакция не найдена
 */
router.get(
  '/:id',
  validate(getTransactionSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const transaction = await transactionsService.findById(id);
    res.json(transaction);
  })
);

/**
 * @swagger
 * /api/transactions:
 *   post:
 *     summary: Создать транзакцию
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - operationId
 *               - emitentId
 *               - emissionId
 *               - quantity
 *               - contractDate
 *             properties:
 *               operationId:
 *                 type: integer
 *                 description: ID типа операции (см. GET /api/transactions/operations)
 *               emitentId:
 *                 type: integer
 *               emissionId:
 *                 type: integer
 *               quantity:
 *                 type: integer
 *               holderFromId:
 *                 type: integer
 *                 description: ID держателя-отправителя (для операций передачи, погашения и т.д.)
 *               holderToId:
 *                 type: integer
 *                 description: ID держателя-получателя (для операций передачи, депонирования и т.д.)
 *               contractDate:
 *                 type: string
 *                 format: date-time
 *               amount:
 *                 type: number
 *                 description: Сумма операции (для операций с денежными средствами)
 *               documentId:
 *                 type: integer
 *                 description: ID документа для привязки к транзакции (опционально)
 *     responses:
 *       201:
 *         description: Транзакция создана
 *       400:
 *         description: Ошибка валидации или недостаточно акций
 */
router.post(
  '/',
  validate(createTransactionSchema),
  asyncHandler(async (req: import('../../middleware/auth').AuthRequest, res) => {
    const transaction = await transactionsService.create(req.body, req.user?.id);
    res.status(201).json(transaction);
  })
);

export default router;