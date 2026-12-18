import { Router } from 'express';
import { body, param } from 'express-validator';
import * as ctrl from '../controllers/project.controller.js';
import { authorizeWorkspaceRoles } from '../middleware/workspaceAccess.js';
import { authorizeProjectAccess } from '../middleware/projectAccess.js';
import { verifyToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../utils/constants.js';

const router = Router({ mergeParams: true });
const PROJECT_ROLES = [ROLES.ADMIN, ROLES.MANAGER];
const idList = body('members')
  .optional()
  .isArray({ max: 100 })
  .withMessage('Members must be an array of workspace member ids')
  .bail()
  .custom((ids) => ids.every((id) => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id)))
  .withMessage('Every member id must be valid');

const nameRule = (optional = false) => {
  const field = body('name');
  return (optional ? field.optional() : field)
    .isString()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Project name must be 2-80 characters');
};

router.get('/', verifyToken, authorizeWorkspaceRoles(), ctrl.list);
router.post(
  '/',
  verifyToken,
  authorizeWorkspaceRoles(...PROJECT_ROLES),
  nameRule(),
  body('description').optional().isString().trim().isLength({ max: 500 }),
  body('color')
    .optional()
    .matches(/^#[0-9a-fA-F]{6}$/),
  idList,
  validate,
  ctrl.create,
);

router.get(
  '/:projectId',
  verifyToken,
  authorizeWorkspaceRoles(),
  param('projectId').isMongoId(),
  validate,
  authorizeProjectAccess(),
  ctrl.get,
);
router.patch(
  '/:projectId',
  verifyToken,
  authorizeWorkspaceRoles(...PROJECT_ROLES),
  param('projectId').isMongoId(),
  nameRule(true),
  body('description').optional().isString().trim().isLength({ max: 500 }),
  body('color')
    .optional()
    .matches(/^#[0-9a-fA-F]{6}$/),
  idList,
  validate,
  authorizeProjectAccess(...PROJECT_ROLES),
  ctrl.update,
);
router.delete(
  '/:projectId',
  verifyToken,
  authorizeWorkspaceRoles(ROLES.ADMIN),
  param('projectId').isMongoId(),
  validate,
  authorizeProjectAccess(ROLES.ADMIN),
  ctrl.remove,
);

export default router;
