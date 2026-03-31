import { Router } from 'express';
import { depositOrdersService } from './deposit-orders.service';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';
import { getAllDepositOrderStatuses } from './deposit-order-statuses';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/deposits/statuses:
 *   get:
 *     summary: Получить список статусов приказов на депонирование с описаниями
 *     description: Возвращает справочник всех возможных статусов сводных приказов на депонирование с их названиями, описаниями и рекомендуемыми цветами для UI
 *     tags: [Deposits]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список статусов приказов
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   code:
 *                     type: string
 *                     enum: [PENDING, PROCESSED, REJECTED]
 *                   name:
 *                     type: string
 *                   description:
 *                     type: string
 *                   color:
 *                     type: string
 */
router.get(
  '/statuses',
  asyncHandler(async (req, res) => {
    const statuses = getAllDepositOrderStatuses();
    res.json(statuses);
  })
);

/**
 * @swagger
 * /api/deposits/orders:
 *   get:
 *     summary: Получить список сводных приказов на депонирование
 *     description: |
 *       Возвращает список сводных приказов на депонирование с возможностью фильтрации.
 *       
 *       **Статусы приказов:**
 *       - **PENDING** - Ожидает обработки (приказ создан, операции не выполнены)
 *       - **PROCESSED** - Обработан (все операции выполнены, транзакции созданы)
 *       - **REJECTED** - Отклонен (приказ отклонен, операции не выполнены)
 *     tags: [Deposits]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: depositoryId
 *         schema:
 *           type: integer
 *         description: Фильтр по депозитарию (номинальному держателю)
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, PROCESSED, REJECTED]
 *         description: |
 *           Фильтр по статусу приказа:
 *           - PENDING - ожидает обработки
 *           - PROCESSED - обработан
 *           - REJECTED - отклонен
 *       - in: query
 *         name: emitentId
 *         schema:
 *           type: integer
 *         description: Фильтр по эмитенту (приказы, содержащие операции с ценными бумагами этого эмитента)
 *     responses:
 *       200:
 *         description: Список всех сводных приказов
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query: any = {};
    if (req.query.depositoryId) {
      query.depositoryId = parseInt(req.query.depositoryId as string, 10);
    }
    if (req.query.status) {
      query.status = req.query.status;
    }
    if (req.query.emitentId) {
      query.emitentId = parseInt(req.query.emitentId as string, 10);
    }

    const orders = await depositOrdersService.findAll(query);
    res.json(orders);
  })
);

/**
 * @swagger
 * /api/deposits/orders/{id}:
 *   get:
 *     summary: Получить сводный приказ по ID
 *     tags: [Deposits]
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
 *         description: Данные сводного приказа
 *       404:
 *         description: Приказ не найден
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const order = await depositOrdersService.findById(id);
    res.json(order);
  })
);

/**
 * @swagger
 * /api/deposits/orders:
 *   post:
 *     summary: Создать сводный приказ на депонирование
 *     tags: [Deposits]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - depositoryId
 *               - items
 *             properties:
 *               depositoryId:
 *                 type: integer
 *                 description: ID депозитария (номинального держателя)
 *               orderDate:
 *                 type: string
 *                 format: date-time
 *                 description: Дата приказа
 *               items:
 *                 type: array
 *                 description: Список операций депонирования
 *                 items:
 *                   type: object
 *                   required:
 *                     - emitentId
 *                     - emissionId
 *                     - quantity
 *                   properties:
 *                     emitentId:
 *                       type: integer
 *                     emissionId:
 *                       type: integer
 *                     holderFromId:
 *                       type: integer
 *                       description: ID держателя-отправителя (опционально)
 *                     holderToId:
 *                       type: integer
 *                       description: ID держателя-получателя (опционально)
 *                     quantity:
 *                       type: integer
 *     responses:
 *       201:
 *         description: Сводный приказ создан
 *       400:
 *         description: Ошибка валидации
 */
router.post(
  '/',
  asyncHandler(async (req: import('../../middleware/auth').AuthRequest, res) => {
    const { depositoryId, orderDate, items } = req.body;
    const order = await depositOrdersService.create(
      {
        depositoryId,
        orderDate: orderDate ? new Date(orderDate) : undefined,
        items,
      },
      req.user?.id
    );
    res.status(201).json(order);
  })
);

/**
 * @swagger
 * /api/deposits/orders/{id}/process:
 *   put:
 *     summary: Обработать сводный приказ (выполнить операции депонирования)
 *     description: |
 *       Обрабатывает сводный приказ на депонирование, выполняя все указанные в нем операции.
 *       
 *       **Процесс обработки:**
 *       1. Проверяется, что приказ в статусе PENDING
 *       2. Для каждого элемента приказа выполняется операция депонирования
 *       3. При успехе операции в результате ставится "+" (плюс)
 *       4. При ошибке в результате ставится "-" (минус) и записывается причина
 *       5. Статус приказа меняется на **PROCESSED**
 *       6. Устанавливается дата обработки и обработчик
 *       
 *       **Примечание:** Приказ может быть обработан только один раз.
 *     tags: [Deposits]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               processedBy:
 *                 type: string
 *                 description: ФИО сотрудника, обработавшего приказ
 *     responses:
 *       200:
 *         description: Приказ обработан, транзакции созданы. Возвращается обновленный приказ с результатами обработки каждого элемента.
 *       400:
 *         description: Ошибка обработки - приказ уже обработан, недостаточно ценных бумаг и т.д.
 *       404:
 *         description: Приказ не найден
 */
router.put(
  '/:id/process',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { processedBy } = req.body;
    const order = await depositOrdersService.process(id, processedBy);
    res.json(order);
  })
);

export default router;
