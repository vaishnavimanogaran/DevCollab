import { Router } from 'express';
import { param } from 'express-validator';
import * as ctrl from '../controllers/notification.controller.js';
import { verifyToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(verifyToken);
router.get('/', ctrl.list);
router.patch('/read-all', ctrl.markAllRead);
router.patch(
  '/:notificationId/read',
  param('notificationId').isMongoId().withMessage('Invalid notification id'),
  validate,
  ctrl.markRead,
);

export default router;
