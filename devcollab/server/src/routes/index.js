import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import workspaceRoutes from './workspace.routes.js';
import inviteRoutes from './invite.routes.js';
import projectRoutes from './project.routes.js';
import taskRoutes from './task.routes.js';
import collaborationRoutes from './collaboration.routes.js';
import notificationRoutes from './notification.routes.js';
import analyticsRoutes from './analytics.routes.js';
import searchRoutes from './search.routes.js';
import uploadRoutes from './upload.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/invites', inviteRoutes);
router.use('/workspaces/:workspaceId/projects/:projectId/tasks', taskRoutes);
router.use('/workspaces/:workspaceId/projects/:projectId', collaborationRoutes);
router.use('/workspaces/:workspaceId/projects', projectRoutes);
router.use('/workspaces/:workspaceId/analytics', analyticsRoutes);
router.use('/workspaces/:workspaceId/search', searchRoutes);
router.use('/workspaces', workspaceRoutes);
router.use('/notifications', notificationRoutes);
router.use('/uploads', uploadRoutes);

export default router;
