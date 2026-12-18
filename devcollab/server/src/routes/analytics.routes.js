import { Router } from 'express';
import * as ctrl from '../controllers/analytics.controller.js';
import { verifyToken } from '../middleware/auth.js';
import { authorizeWorkspaceRoles } from '../middleware/workspaceAccess.js';
import { ROLES } from '../utils/constants.js';

const router = Router({ mergeParams: true });

router.get(
  '/',
  verifyToken,
  authorizeWorkspaceRoles(ROLES.ADMIN, ROLES.MANAGER),
  ctrl.overview,
);

export default router;
