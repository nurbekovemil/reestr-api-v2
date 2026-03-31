import { Router } from 'express';
import { notificationsService } from './notifications.service';
import { asyncHandler } from '../../utils/async-handler';
import { authMiddleware } from '../../middleware/auth';

const router = Router();

router.use(authMiddleware);

/**
 * @swagger
 * /api/notifications/{emitentId}:
 *   get:
 *     summary: Получить уведомления эмитента
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: emitentId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: isRead
 *         schema:
 *           type: boolean
 *         description: Фильтр по статусу прочтения
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [REGISTRY_CHANGE, LARGE_HOLDER, MONTHLY_REPORT, ANNUAL_LIST, OPERATION_COMPLETED, UNIDENTIFIED_SECURITIES, OTHER]
 *         description: Фильтр по типу уведомления
 *     responses:
 *       200:
 *         description: Список уведомлений
 */
router.get(
  '/:emitentId',
  asyncHandler(async (req, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const options: any = {};

    if (req.query.isRead !== undefined) {
      options.isRead = req.query.isRead === 'true';
    }
    if (req.query.type) {
      options.type = req.query.type;
    }

    const notifications = await notificationsService.findByEmitent(
      emitentId,
      options
    );
    res.json(notifications);
  })
);

/**
 * @swagger
 * /api/notifications/{id}/read:
 *   put:
 *     summary: Отметить уведомление как прочитанное
 *     tags: [Notifications]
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
 *         description: Уведомление отмечено как прочитанное
 */
router.put(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const notification = await notificationsService.markAsRead(id);
    res.json(notification);
  })
);

/**
 * @swagger
 * /api/notifications/{emitentId}/read-all:
 *   put:
 *     summary: Отметить все уведомления эмитента как прочитанные
 *     tags: [Notifications]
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
 *         description: Все уведомления отмечены как прочитанные
 */
router.put(
  '/:emitentId/read-all',
  asyncHandler(async (req, res) => {
    const emitentId = parseInt(req.params.emitentId, 10);
    const result = await notificationsService.markAllAsRead(emitentId);
    res.json({ message: `Отмечено ${result.count} уведомлений как прочитанные` });
  })
);

export default router;
