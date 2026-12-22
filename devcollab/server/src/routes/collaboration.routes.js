import { Router } from 'express';
import { body, param } from 'express-validator';
import * as ctrl from '../controllers/collaboration.controller.js';
import { authorizeWorkspaceRoles } from '../middleware/workspaceAccess.js';
import { authorizeProjectAccess } from '../middleware/projectAccess.js';
import { verifyToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { requireStorageConfigured, singleAttachment } from '../config/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as taskService from '../services/task.service.js';

const router = Router({ mergeParams: true });
const projectAccess = [verifyToken, authorizeWorkspaceRoles(), authorizeProjectAccess()];
const taskAccess = asyncHandler(async (req, _res, next) => {
  await taskService.getTask(
    req.project,
    req.params.taskId,
    req.user._id,
    req.workspaceRole,
  );
  next();
});

router.get('/activity', ...projectAccess, ctrl.listActivity);
router.get('/messages', ...projectAccess, ctrl.listMessages);
router.post(
  '/messages',
  ...projectAccess,
  body('content')
    .isString()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message must be 1-2000 characters'),
  validate,
  ctrl.createMessage,
);
router.get(
  '/tasks/:taskId/comments',
  ...projectAccess,
  param('taskId').isMongoId().withMessage('Invalid task id'),
  validate,
  ctrl.listComments,
);
router.post(
  '/tasks/:taskId/comments',
  ...projectAccess,
  param('taskId').isMongoId().withMessage('Invalid task id'),
  body('content')
    .isString()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Comment must be 1-2000 characters'),
  validate,
  ctrl.createComment,
);
router.post(
  '/tasks/:taskId/attachments',
  ...projectAccess,
  param('taskId').isMongoId().withMessage('Invalid task id'),
  validate,
  taskAccess,
  requireStorageConfigured,
  singleAttachment.single('file'),
  ctrl.uploadAttachment,
);

export default router;
