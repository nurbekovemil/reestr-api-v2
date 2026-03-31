import { Router } from 'express';
import { certificatesService } from './certificates.service';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';
import { getAllCertificateStatuses } from './certificate-statuses';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/certificates/statuses:
 *   get:
 *     summary: Получить список статусов сертификатов с описаниями
 *     description: Возвращает справочник всех возможных статусов сертификатов с их названиями, описаниями и рекомендуемыми цветами для UI
 *     tags: [Certificates]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Список статусов сертификатов
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   code:
 *                     type: string
 *                     enum: [VALID, LOST, CANCELLED, REPLACED]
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
    const statuses = getAllCertificateStatuses();
    res.json(statuses);
  })
);

/**
 * @swagger
 * /api/certificates:
 *   get:
 *     summary: Получить список сертификатов
 *     description: |
 *       Возвращает список сертификатов на ценные бумаги с возможностью фильтрации.
 *       
 *       **Статусы сертификатов:**
 *       - **VALID** - Действителен (сертификат выдан и действует)
 *       - **LOST** - Утрачен (сертификат утерян держателем, может быть выдан дубликат)
 *       - **CANCELLED** - Погашен (сертификат погашен по различным причинам)
 *       - **REPLACED** - Заменен (утраченный сертификат, взамен которого выдан новый)
 *     tags: [Certificates]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: holderId
 *         schema:
 *           type: integer
 *         description: Фильтр по держателю
 *       - in: query
 *         name: securityId
 *         schema:
 *           type: integer
 *         description: Фильтр по ценной бумаге
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [VALID, LOST, CANCELLED, REPLACED]
 *         description: |
 *           Фильтр по статусу сертификата:
 *           - VALID - действителен
 *           - LOST - утрачен
 *           - CANCELLED - погашен
 *           - REPLACED - заменен новым
 *       - in: query
 *         name: emitentId
 *         schema:
 *           type: integer
 *         description: Фильтр по эмитенту
 *     responses:
 *       200:
 *         description: Список всех сертификатов
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query: any = {};
    if (req.query.holderId) {
      query.holderId = parseInt(req.query.holderId as string, 10);
    }
    if (req.query.securityId) {
      query.securityId = parseInt(req.query.securityId as string, 10);
    }
    if (req.query.status) {
      query.status = req.query.status;
    }
    if (req.query.emitentId) {
      query.emitentId = parseInt(req.query.emitentId as string, 10);
    }

    const certificates = await certificatesService.findAll(query);
    res.json(certificates);
  })
);

/**
 * @swagger
 * /api/certificates/{id}:
 *   get:
 *     summary: Получить сертификат по ID
 *     tags: [Certificates]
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
 *         description: Данные сертификата
 *       404:
 *         description: Сертификат не найден
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const certificate = await certificatesService.findById(id);
    res.json(certificate);
  })
);

/**
 * @swagger
 * /api/certificates/issue:
 *   post:
 *     summary: Выдать сертификат
 *     description: |
 *       Выдает новый сертификат держателю на указанное количество ценных бумаг.
 *       
 *       **Процесс выдачи:**
 *       1. Проверяется существование ценной бумаги (security)
 *       2. Проверяется, что количество не превышает количество акций у держателя
 *       3. Генерируется уникальный номер сертификата в формате CERT-{ГОД}-{НОМЕР}
 *       4. Создается сертификат со статусом **VALID** (действителен)
 *       5. Устанавливается дата выдачи
 *       
 *       **Примечание:** Один держатель может иметь несколько сертификатов на одну и ту же ценную бумагу.
 *     tags: [Certificates]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - securityId
 *               - quantity
 *               - issueReason
 *             properties:
 *               securityId:
 *                 type: integer
 *                 description: ID ценной бумаги, на которую выдается сертификат
 *               quantity:
 *                 type: integer
 *                 description: Количество ценных бумаг, указываемое в сертификате
 *               issueReason:
 *                 type: string
 *                 description: Причина выдачи сертификата (обязательно)
 *               receivedBy:
 *                 type: string
 *                 description: ФИО лица, получившего сертификат (для учета)
 *     responses:
 *       201:
 *         description: Сертификат выдан со статусом VALID
 *       400:
 *         description: Ошибка валидации - количество превышает доступное количество ценных бумаг
 *       404:
 *         description: Ценная бумага не найдена
 */
router.post(
  '/issue',
  asyncHandler(async (req, res) => {
    const { securityId, quantity, issueReason, receivedBy } = req.body;
    const certificate = await certificatesService.issue(
      securityId,
      quantity,
      issueReason,
      receivedBy,
      (req as import('../../middleware/auth').AuthRequest).user?.id
    );
    res.status(201).json(certificate);
  })
);

/**
 * @swagger
 * /api/certificates/{id}/cancel:
 *   put:
 *     summary: Погасить сертификат
 *     description: |
 *       Погашает сертификат (статус меняется с VALID на CANCELLED).
 *       
 *       **Причины погашения:**
 *       - Обмен на новый сертификат с другими реквизитами
 *       - Передача ценных бумаг другому держателю
 *       - Погашение акций эмитентом
 *       - Другие основания согласно законодательству
 *       
 *       **Примечание:** Погасить можно только действительные сертификаты (статус VALID).
 *     tags: [Certificates]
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
 *               - cancelReason
 *             properties:
 *               cancelReason:
 *                 type: string
 *                 description: Причина погашения сертификата (обязательно)
 *               receivedBy:
 *                 type: string
 *                 description: ФИО лица, сдавшего сертификат на погашение
 *     responses:
 *       200:
 *         description: Сертификат погашен (статус CANCELLED)
 *       400:
 *         description: Сертификат уже погашен или утрачен
 *       404:
 *         description: Сертификат не найден
 */
router.put(
  '/:id/cancel',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { cancelReason, receivedBy } = req.body;
    const certificate = await certificatesService.cancel(
      id,
      cancelReason,
      receivedBy
    );
    res.json(certificate);
  })
);

/**
 * @swagger
 * /api/certificates/{id}/lost:
 *   put:
 *     summary: Отметить сертификат как утраченный
 *     description: |
 *       Отмечает сертификат как утраченный (статус меняется с VALID на LOST).
 *       
 *       После отметки как утраченный, можно выдать новый сертификат взамен через endpoint `/api/certificates/{id}/replace`.
 *       
 *       **Примечание:** Изменить статус можно только у действительных сертификатов (VALID).
 *     tags: [Certificates]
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
 *         description: Сертификат отмечен как утраченный (статус LOST)
 *       400:
 *         description: Сертификат уже погашен или утрачен
 *       404:
 *         description: Сертификат не найден
 */
router.put(
  '/:id/lost',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const certificate = await certificatesService.markAsLost(id);
    res.json(certificate);
  })
);

/**
 * @swagger
 * /api/certificates/{id}/replace:
 *   post:
 *     summary: Выдать новый сертификат взамен утраченного
 *     description: |
 *       Выдает новый сертификат-дубликат взамен утраченного.
 *       
 *       **Процесс замены:**
 *       1. Проверяется, что оригинальный сертификат в статусе LOST (утрачен)
 *       2. Оригинальный сертификат переводится в статус **REPLACED**
 *       3. Выдается новый сертификат со статусом **VALID** на то же количество ценных бумаг
 *       4. Новому сертификату присваивается новый номер
 *       
 *       **Примечание:** Заменить можно только утраченные сертификаты (статус LOST).
 *     tags: [Certificates]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID утраченного сертификата для замены
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               receivedBy:
 *                 type: string
 *                 description: ФИО лица, получившего новый сертификат
 *     responses:
 *       201:
 *         description: Новый сертификат выдан (статус VALID), оригинал переведен в статус REPLACED
 *       400:
 *         description: Ошибка - сертификат не был отмечен как утраченный (должен быть в статусе LOST)
 *       404:
 *         description: Сертификат не найден
 */
router.post(
  '/:id/replace',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { receivedBy } = req.body;
    const certificate = await certificatesService.replaceLost(id, receivedBy);
    res.status(201).json(certificate);
  })
);

export default router;
