import { Router } from 'express';
import { query } from 'express-validator';
import * as ctrl from '../controllers/search.controller.js';
import { verifyToken } from '../middleware/auth.js';
import { authorizeWorkspaceRoles } from '../middleware/workspaceAccess.js';
import { validate } from '../middleware/validate.js';

const router = Router({ mergeParams: true });

router.get(
  '/',
  verifyToken,
  authorizeWorkspaceRoles(),
  query('q')
    .isString()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Search query must be 2-80 characters'),
  validate,
  ctrl.search,
);

export default router;
