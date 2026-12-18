import { Router } from 'express';
import { body, param } from 'express-validator';
import * as ctrl from '../controllers/task.controller.js';
import { authorizeWorkspaceRoles } from '../middleware/workspaceAccess.js';
import { authorizeProjectAccess } from '../middleware/projectAccess.js';
import { verifyToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';

const router = Router({ mergeParams: true });
const STATUSES = ['Backlog', 'To Do', 'In Progress', 'In Review', 'Done'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const MANAGERS = [ROLES.ADMIN, ROLES.MANAGER];
const taskIdRules = [param('taskId').isMongoId().withMessage('Invalid task id')];
const titleRule = (optional = false) => {
  const field = body('title');
  return (optional ? field.optional() : field)
    .isString()
    .trim()
    .isLength({ min: 2, max: 160 })
    .withMessage('Task title must be 2-160 characters');
};

const projectMemberAccess = [
  verifyToken,
  authorizeWorkspaceRoles(),
  authorizeProjectAccess(),
];
const projectManagerAccess = [
  verifyToken,
  authorizeWorkspaceRoles(...MANAGERS),
  authorizeProjectAccess(...MANAGERS),
];

router.get('/', ...projectMemberAccess, ctrl.list);
router.post(
  '/',
  ...projectManagerAccess,
  titleRule(),
  body('description').optional().isString().trim().isLength({ max: 5000 }),
  body('status').optional().isIn(STATUSES),
  body('priority').optional().isIn(PRIORITIES),
  body('assignee').optional({ values: 'falsy' }).isMongoId(),
  body('labels').optional().isArray({ max: 12 }),
  body('labels.*').optional().isString().trim().isLength({ min: 1, max: 30 }),
  body('dueDate').optional({ values: 'falsy' }).isISO8601().toDate(),
  validate,
  ctrl.create,
);
router.get('/:taskId', ...projectMemberAccess, taskIdRules, validate, ctrl.get);
router.patch(
  '/:taskId',
  ...projectMemberAccess,
  taskIdRules,
  titleRule(true),
  body('description').optional().isString().trim().isLength({ max: 5000 }),
  body('status').optional().isIn(STATUSES),
  body('priority').optional().isIn(PRIORITIES),
  body('assignee').optional({ values: 'falsy' }).isMongoId(),
  body('labels').optional().isArray({ max: 12 }),
  body('labels.*').optional().isString().trim().isLength({ min: 1, max: 30 }),
  body('dueDate').optional({ values: 'falsy' }).isISO8601().toDate(),
  validate,
  ctrl.update,
);
router.delete('/:taskId', ...projectManagerAccess, taskIdRules, validate, ctrl.remove);
router.post(
  '/:taskId/move',
  ...projectMemberAccess,
  taskIdRules,
  body('status').isIn(STATUSES),
  body('orderIds').isArray({ min: 1, max: 500 }),
  body('orderIds.*').isMongoId(),
  validate,
  ctrl.move,
);

export default router;
