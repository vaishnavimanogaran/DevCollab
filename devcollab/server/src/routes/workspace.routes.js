import { Router } from 'express';
import { body, param } from 'express-validator';
import * as ctrl from '../controllers/workspace.controller.js';
import { validate } from '../middleware/validate.js';
import { verifyToken } from '../middleware/auth.js';
import { authorizeWorkspaceRoles } from '../middleware/workspaceAccess.js';
import { ROLES, ROLE_LIST } from '../utils/constants.js';

const router = Router();
const { ADMIN } = ROLES;

const nameRule = (optional) => {
  const rule = body('name');
  return (optional ? rule.optional() : rule)
    .isString()
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Workspace name must be 2-60 characters');
};
const descRule = body('description')
  .optional()
  .isString()
  .trim()
  .isLength({ max: 300 })
  .withMessage('Description must be at most 300 characters');
const roleRule = body('role').isIn(ROLE_LIST).withMessage(`Role must be one of: ${ROLE_LIST.join(', ')}`);

router.use(verifyToken);

router.route('/').get(ctrl.list).post(nameRule(false), descRule, validate, ctrl.create);

const W = '/:workspaceId';
router.get(W, authorizeWorkspaceRoles(), ctrl.get);
router.patch(W, authorizeWorkspaceRoles(ADMIN), nameRule(true), descRule, validate, ctrl.update);
router.delete(W, authorizeWorkspaceRoles(ADMIN), ctrl.remove);

// Members (any member can list; only Admin can change)
router.get(`${W}/members`, authorizeWorkspaceRoles(), ctrl.members);
router.patch(
  `${W}/members/:userId`,
  authorizeWorkspaceRoles(ADMIN),
  param('userId').isMongoId().withMessage('Invalid user id'),
  roleRule,
  validate,
  ctrl.updateMember,
);
router.delete(
  `${W}/members/:userId`,
  authorizeWorkspaceRoles(ADMIN),
  param('userId').isMongoId().withMessage('Invalid user id'),
  validate,
  ctrl.removeMember,
);

// Invites (Admin only)
router.get(`${W}/invites`, authorizeWorkspaceRoles(ADMIN), ctrl.listInvites);
router.post(
  `${W}/invites`,
  authorizeWorkspaceRoles(ADMIN),
  body('email').optional({ values: 'falsy' }).isString().trim().toLowerCase().isEmail().withMessage('Enter a valid email'),
  roleRule,
  validate,
  ctrl.createInvite,
);
router.delete(
  `${W}/invites/:inviteId`,
  authorizeWorkspaceRoles(ADMIN),
  param('inviteId').isMongoId().withMessage('Invalid invite id'),
  validate,
  ctrl.revokeInvite,
);

export default router;
