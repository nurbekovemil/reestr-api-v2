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
} from './reports.schema';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/reports/extract/{emitentId}:
 *   get:
 *     summary: Выписка из реестра
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: emissionTypeId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: emissionId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: minPercent
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: Выписка из реестра
 */
router.get(
  '/extract/:emitentId',
  validate(getExtractSchema),
  asyncHandler(async (req, res) => {
    const extract = await reportsService.getRegistryExtract(
      req.params.emitentId as number,
      {
        emissionTypeId: req.query.emissionTypeId as number | undefined,
        emissionId: req.query.emissionId as number | undefined,
        minPercent: req.query.minPercent as number | undefined,
      }
    );
    res.json(extract);
  })
);

/**
 * @swagger
 * /api/reports/owners/{emitentId}:
 *   get:
 *     summary: Реестр собственников
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: emissionId
 *         schema:
 *           type: integer
 *       - in: query
 *         name: minPercent
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: Реестр собственников
 */
router.get(
  '/owners/:emitentId',
  validate(getOwnersSchema),
  asyncHandler(async (req, res) => {
    const owners = await reportsService.getOwnersRegistry(
      req.params.emitentId as number,
      {
        emissionId: req.query.emissionId as number | undefined,
        minPercent: req.query.minPercent as number | undefined,
      }
    );
    res.json(owners);
  })
);

/**
 * @swagger
 * /api/reports/account/{emitentId}/{holderId}:
 *   get:
 *     summary: Лицевой счет держателя
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: path
 *         name: holderId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Лицевой счет держателя с транзакциями
 */
router.get(
  '/account/:emitentId/:holderId',
  validate(getAccountSchema),
  asyncHandler(async (req, res) => {
    const account = await reportsService.getHolderAccount(
      req.params.emitentId as number,
      req.params.holderId as number
    );
    res.json(account);
  })
);

/**
 * @swagger
 * /api/reports/quarterly:
 *   get:
 *     summary: Квартальный отчет
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *       - in: query
 *         name: quarter
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 4
 *     responses:
 *       200:
 *         description: Квартальный отчет
 */
router.get(
  '/quarterly',
  validate(getQuarterlySchema),
  asyncHandler(async (req, res) => {
    const report = await reportsService.getQuarterlyReport({
      year: req.query.year as number | undefined,
      quarter: req.query.quarter as number | undefined,
    });
    res.json(report);
  })
);

/**
 * @swagger
 * /api/reports/dashboard:
 *   get:
 *     summary: Получить статистику (dashboard)
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Статистика системы
 */
router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const dashboard = await reportsService.getDashboard();
    res.json(dashboard);
  })
);

/**
 * @swagger
 * /api/reports/blocked/{emitentId}:
 *   get:
 *     summary: Заблокированные ценные бумаги
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Список заблокированных ценных бумаг
 */
router.get(
  '/blocked/:emitentId',
  validate(getBlockedSecuritiesSchema),
  asyncHandler(async (req, res) => {
    const blocked = await reportsService.getBlockedSecurities(
      req.params.emitentId as number
    );
    res.json(blocked);
  })
);

/**
 * @swagger
 * /api/reports/pledged/{emitentId}:
 *   get:
 *     summary: Заложенные ценные бумаги
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Список заложенных ценных бумаг
 */
router.get(
  '/pledged/:emitentId',
  validate(getPledgedSecuritiesSchema),
  asyncHandler(async (req, res) => {
    const pledged = await reportsService.getPledgedSecurities(
      req.params.emitentId as number
    );
    res.json(pledged);
  })
);

export default router;