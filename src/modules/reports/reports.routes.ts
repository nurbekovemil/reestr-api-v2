// @ts-nocheck
import { Router } from 'express';
import { reportsService } from './reports.service';
import { validate } from '../../middleware/validate';
import {
  getExtractSchema,
  getOwnersSchema,
  getAccountSchema,
  getQuarterlySchema,
  getBlockedSecuritiesSchema,
  getPledgedSecuritiesSchema,
  getTransferOrderSchema,
  getShareholderRegisterSchema,
  getNominalHoldersRegisterSchema,
  getNominalHoldersByEmissionSchema,
  getJournalSchema,
  getDashboardSchema,
  getExtractIssuesSchema,
  getExtractIssueByIdSchema,
  deleteExtractIssueByIdSchema,
} from './reports.schema';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware, AuthRequest } from '../../middleware/auth';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/reports/extract/{emitentId}/{holderId}:
 *   get:
 *     summary: Выписка из реестра
 *     description: Данные эмитента, держателя и список эмиссий акций с балансом по каждому. Период — только эмиссии с операциями в диапазоне дат.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *         description: ID эмитента
 *       - in: path
 *         name: holderId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 5
 *         description: ID держателя
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *         description: Начало периода (вместе с endDate)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-12-31"
 *         description: Конец периода (вместе с startDate)
 *     responses:
 *       200:
 *         description: Выписка — emitent, holder, emissions (список позиций с балансом)
 *       404:
 *         description: Эмитент или держатель не найден
 */
router.get(
  '/extract/:emitentId/:holderId',
  validate(getExtractSchema),
  asyncHandler(async (req: AuthRequest, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const holderId = parseInt(req.params.holderId, 10);
    const period =
      req.query.startDate && req.query.endDate
        ? { startDate: req.query.startDate as Date, endDate: req.query.endDate as Date }
        : undefined;
    const extract = await reportsService.getRegistryExtract(emitentId, holderId, period);
    await reportsService.saveRegistryExtractIssue({
      emitentId,
      holderId,
      requestedById: req.user?.id,
      periodStart: period?.startDate,
      periodEnd: period?.endDate,
      snapshot: extract,
    });
    res.json(extract);
  })
);

/**
 * @swagger
 * /api/reports/extract-issues:
 *   get:
 *     summary: Список сохранённых выписок из реестра
 *     description: Выданные выписки с фильтрами и пагинацией. Без поля snapshot (полные данные — в GET по id).
 *     tags: [Reports]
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
 *         description: Фильтр по держателю
 *       - in: query
 *         name: requestedById
 *         schema:
 *           type: integer
 *         description: Фильтр по пользователю, запросившему выписку
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Начало периода по дате выдачи
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Конец периода по дате выдачи
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: data (массив записей), pagination (page, limit, total, totalPages, hasNext, hasPrev)
 */
router.get(
  '/extract-issues',
  validate(getExtractIssuesSchema),
  asyncHandler(async (req, res) => {
    const q = req.query as {
      emitentId?: number;
      holderId?: number;
      requestedById?: number;
      startDate?: Date;
      endDate?: Date;
    };
    const result = await reportsService.getRegistryExtractIssues({
      emitentId: q.emitentId,
      holderId: q.holderId,
      requestedById: q.requestedById,
      startDate: q.startDate,
      endDate: q.endDate,
    });
    res.json(result);
  })
);

/**
 * @swagger
 * /api/reports/extract-issues/{id}:
 *   get:
 *     summary: Сохранённая выписка по id
 *     description: Полная запись выписки, включая snapshot (данные выписки на момент выдачи).
 *     tags: [Reports]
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
 *         description: Запись выписки (id, emitentId, holderId, issuedAt, periodStart, periodEnd, requestedBy, emitent, holder, snapshot)
 *       404:
 *         description: Выписка не найдена
 */
router.get(
  '/extract-issues/:id',
  validate(getExtractIssueByIdSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const issue = await reportsService.getRegistryExtractIssueById(id);
    res.json(issue);
  })
);

/**
 * @swagger
 * /api/reports/extract-issues/{id}:
 *   delete:
 *     summary: Удалить сохранённую выписку
 *     description: Удаляет запись выписки по id. Возвращает 204 без тела.
 *     tags: [Reports]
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
 *         description: Выписка удалена
 *       404:
 *         description: Выписка не найдена
 */
router.delete(
  '/extract-issues/:id',
  validate(deleteExtractIssueByIdSchema),
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    await reportsService.deleteRegistryExtractIssue(id);
    res.status(204).send();
  })
);

/**
 * @swagger
 * /api/reports/transfer-order/{transactionId}:
 *   get:
 *     summary: Отчёт для передаточного распоряжения
 *     description: Эмитент, передающая сторона (holderFrom), принимающая сторона (holderTo), передаваемые ценные бумаги (эмиссия, количество, операция, дата). Данные из транзакции передачи.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: transactionId
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID транзакции передачи
 *     responses:
 *       200:
 *         description: Данные для передаточного распоряжения (emitent, holderFrom, holderTo, securities, contractDate, incomingDocuments)
 *       400:
 *         description: Транзакция не является передачей
 *       404:
 *         description: Транзакция не найдена
 */
router.get(
  '/transfer-order/:transactionId',
  validate(getTransferOrderSchema),
  asyncHandler(async (req, res) => {
    const transactionId = parseInt(req.params.transactionId, 10);
    const report = await reportsService.getTransferOrderReport(transactionId);
    res.json(report);
  })
);

/**
 * @swagger
 * /api/reports/owners/{emitentId}:
 *   get:
 *     summary: Реестр собственников
 *     description: Список держателей с позициями и долей. Период — только держатели с операциями в диапазоне дат.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: emissionId
 *         schema:
 *           type: integer
 *           example: 2
 *         description: Фильтр по эмиссии
 *       - in: query
 *         name: minPercent
 *         schema:
 *           type: number
 *           example: 5
 *         description: Минимальная доля (%)
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *         description: Начало периода
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-12-31"
 *         description: Конец периода
 *     responses:
 *       200:
 *         description: Реестр собственников (owners, acceptedInPledge)
 */
router.get(
  '/owners/:emitentId',
  validate(getOwnersSchema),
  asyncHandler(async (req, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const period =
      req.query.startDate && req.query.endDate
        ? { startDate: req.query.startDate as Date, endDate: req.query.endDate as Date }
        : undefined;
    const owners = await reportsService.getOwnersRegistry(emitentId, {
      emissionId: req.query.emissionId
        ? parseInt(req.query.emissionId as string, 10)
        : undefined,
      minPercent: req.query.minPercent
        ? parseFloat(req.query.minPercent as string)
        : undefined,
      ...period,
    });
    res.json(owners);
  })
);

/**
 * @swagger
 * /api/reports/shareholder-register/{emitentId}:
 *   get:
 *     summary: Реестр акционеров
 *     description: Наименование, простые акции, номинал простых, привилегированные, номинал привилегированных, % от количества, регион. Период — только держатели с операциями в диапазоне.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: emissionId
 *         schema:
 *           type: integer
 *           example: 2
 *       - in: query
 *         name: minPercent
 *         schema:
 *           type: number
 *           example: 1
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-12-31"
 *     responses:
 *       200:
 *         description: totalQuantity, rows (name, commonQuantity, commonNominal, preferredQuantity, preferredNominal, percentOfQuantity, region)
 */
router.get(
  '/shareholder-register/:emitentId',
  validate(getShareholderRegisterSchema),
  asyncHandler(async (req, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const period =
      req.query.startDate && req.query.endDate
        ? { startDate: req.query.startDate as Date, endDate: req.query.endDate as Date }
        : undefined;
    const data = await reportsService.getShareholderRegister(emitentId, {
      emissionId: req.query.emissionId ? parseInt(req.query.emissionId as string, 10) : undefined,
      minPercent: req.query.minPercent ? parseFloat(req.query.minPercent as string) : undefined,
      ...period,
    });
    res.json(data);
  })
);

/**
 * @swagger
 * /api/reports/nominal-holders/{emitentId}:
 *   get:
 *     summary: Реестр владельцев именных ЦБ
 *     description: Ф.И.О, простые/привилегированные акции и номиналы, % от кол-во, паспорт, адрес, регион. Период — только держатели с операциями в диапазоне.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: emissionId
 *         schema:
 *           type: integer
 *           example: 2
 *       - in: query
 *         name: minPercent
 *         schema:
 *           type: number
 *           example: 1
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-12-31"
 *     responses:
 *       200:
 *         description: totalQuantity, rows (fullName, commonQuantity, commonNominal, preferredQuantity, preferredNominal, percentOfQuantity, passport, address, region)
 */
router.get(
  '/nominal-holders/:emitentId',
  validate(getNominalHoldersRegisterSchema),
  asyncHandler(async (req, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const period =
      req.query.startDate && req.query.endDate
        ? { startDate: req.query.startDate as Date, endDate: req.query.endDate as Date }
        : undefined;
    const data = await reportsService.getNominalHoldersRegister(emitentId, {
      emissionId: req.query.emissionId ? parseInt(req.query.emissionId as string, 10) : undefined,
      minPercent: req.query.minPercent ? parseFloat(req.query.minPercent as string) : undefined,
      ...period,
    });
    res.json(data);
  })
);

/**
 * @swagger
 * /api/reports/nominal-holders-by-emission/{emitentId}:
 *   get:
 *     summary: Реестр владельцев именных по номерам ЦБ
 *     description: Обязателен выбор эмиссии (emissionId). Наименование, эмиссия, простые/привилегированные акции и номиналы, % от кол-во. Период — только держатели с операциями в диапазоне.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: emissionId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 2
 *         description: ID эмиссии (обязательно)
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-12-31"
 *     responses:
 *       200:
 *         description: emission, totalQuantity, rows (name, emission, commonQuantity, commonNominal, preferredQuantity, preferredNominal, percentOfQuantity)
 */
router.get(
  '/nominal-holders-by-emission/:emitentId',
  validate(getNominalHoldersByEmissionSchema),
  asyncHandler(async (req, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const emissionId = parseInt(req.query.emissionId as string, 10);
    const period =
      req.query.startDate && req.query.endDate
        ? { startDate: req.query.startDate as Date, endDate: req.query.endDate as Date }
        : undefined;
    const data = await reportsService.getNominalHoldersByEmission(
      emitentId,
      emissionId,
      period
    );
    res.json(data);
  })
);

/**
 * @swagger
 * /api/reports/account/{emitentId}/{holderId}:
 *   get:
 *     summary: Лицевой счет держателя
 *     description: Позиции и транзакции. Период — фильтр транзакций по дате операции.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: path
 *         name: holderId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 5
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-12-31"
 *     responses:
 *       200:
 *         description: Лицевой счет держателя (emitent, holder, securities, transactions)
 */
router.get(
  '/account/:emitentId/:holderId',
  validate(getAccountSchema),
  asyncHandler(async (req, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const holderId = parseInt(req.params.holderId, 10);
    const period =
      req.query.startDate && req.query.endDate
        ? { startDate: req.query.startDate as Date, endDate: req.query.endDate as Date }
        : undefined;
    const account = await reportsService.getHolderAccount(
      emitentId,
      holderId,
      period
    );
    res.json(account);
  })
);

/**
 * @swagger
 * /api/reports/quarterly:
 *   get:
 *     summary: Квартальный отчет
 *     description: Группировка операций по эмитенту/эмиссии/операции. Период — year/quarter или startDate/endDate.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *           example: 2025
 *       - in: query
 *         name: quarter
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 4
 *           example: 1
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *         description: Явный период (вместо year/quarter)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-03-31"
 *     responses:
 *       200:
 *         description: Квартальный отчет (массив с группировкой)
 */
router.get(
  '/quarterly',
  validate(getQuarterlySchema),
  asyncHandler(async (req, res) => {
    const period =
      req.query.startDate && req.query.endDate
        ? { startDate: req.query.startDate as Date, endDate: req.query.endDate as Date }
        : undefined;
    const report = await reportsService.getQuarterlyReport({
      year: req.query.year
        ? parseInt(req.query.year as string, 10)
        : undefined,
      quarter: req.query.quarter
        ? parseInt(req.query.quarter as string, 10)
        : undefined,
      ...period,
    });
    res.json(report);
  })
);

/**
 * @swagger
 * /api/reports/dashboard:
 *   get:
 *     summary: Получить статистику (dashboard)
 *     description: При указании периода в ответ добавляются period и transactionCountInPeriod.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-12-31"
 *     responses:
 *       200:
 *         description: Статистика (holderCount, emitentCount, emissionCount, totalVolumePrice, при периоде — period, transactionCountInPeriod)
 */
router.get(
  '/dashboard',
  validate(getDashboardSchema),
  asyncHandler(async (req, res) => {
    const period =
      req.query.startDate && req.query.endDate
        ? { startDate: req.query.startDate as Date, endDate: req.query.endDate as Date }
        : undefined;
    const dashboard = await reportsService.getDashboard(period);
    res.json(dashboard);
  })
);

/**
 * @swagger
 * /api/reports/blocked/{emitentId}:
 *   get:
 *     summary: Заблокированные ценные бумаги
 *     description: Период — фильтр по дате блокировки (blockDate).
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-12-31"
 *     responses:
 *       200:
 *         description: Список заблокированных ценных бумаг
 */
router.get(
  '/blocked/:emitentId',
  validate(getBlockedSecuritiesSchema),
  asyncHandler(async (req, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const period =
      req.query.startDate && req.query.endDate
        ? { startDate: req.query.startDate as Date, endDate: req.query.endDate as Date }
        : undefined;
    const blocked = await reportsService.getBlockedSecurities(emitentId, period);
    res.json(blocked);
  })
);

/**
 * @swagger
 * /api/reports/pledged/{emitentId}:
 *   get:
 *     summary: Заложенные ценные бумаги
 *     description: Период — только ЦБ держателей с операцией в диапазоне дат.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-12-31"
 *     responses:
 *       200:
 *         description: Список заложенных ценных бумаг
 */
router.get(
  '/pledged/:emitentId',
  validate(getPledgedSecuritiesSchema),
  asyncHandler(async (req, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const period =
      req.query.startDate && req.query.endDate
        ? { startDate: req.query.startDate as Date, endDate: req.query.endDate as Date }
        : undefined;
    const pledged = await reportsService.getPledgedSecurities(emitentId, period);
    res.json(pledged);
  })
);

/**
 * @swagger
 * /api/reports/journal/{emitentId}:
 *   get:
 *     summary: Регистрационный журнал
 *     description: Транзакции по эмитенту. Период и эмиссия — фильтр по дате операции и эмиссии.
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *           example: 1
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-01-01"
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *           example: "2025-12-31"
 *       - in: query
 *         name: emissionId
 *         schema:
 *           type: integer
 *           example: 2
 *     responses:
 *       200:
 *         description: Регистрационный журнал (массив записей)
 */
router.get(
  '/journal/:emitentId',
  validate(getJournalSchema),
  asyncHandler(async (req, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const options: {
      startDate?: Date;
      endDate?: Date;
      emissionId?: number;
    } = {};
    if (req.query.startDate && req.query.endDate) {
      options.startDate = req.query.startDate as Date;
      options.endDate = req.query.endDate as Date;
    }
    if (req.query.emissionId) {
      options.emissionId = parseInt(req.query.emissionId as string, 10);
    }
    const journal = await reportsService.getRegistrationJournal(emitentId, options);
    res.json(journal);
  })
);

export default router;