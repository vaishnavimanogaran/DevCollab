import mongoose from 'mongoose';
import Workspace from '../models/Workspace.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * authorizeWorkspaceRoles(...roles)
 * Loads :workspaceId, verifies the caller is a member, and (if roles are given) that their
 * role in THIS workspace is one of them. Attaches req.workspace and req.workspaceRole.
 * Non-members get 404 so workspace existence isn't leaked.
 */
export const authorizeWorkspaceRoles = (...roles) =>
  asyncHandler(async (req, _res, next) => {
    const { workspaceId } = req.params;
    if (!mongoose.isValidObjectId(workspaceId)) throw ApiError.badRequest('Invalid workspace id');

    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) throw ApiError.notFound('Workspace not found');

    const membership = workspace.members.find((m) => String(m.user) === String(req.user._id));
    if (!membership) throw ApiError.notFound('Workspace not found');

    if (roles.length && !roles.includes(membership.role)) {
      throw ApiError.forbidden('You do not have permission to perform this action');
    }

    req.workspace = workspace;
    req.workspaceRole = membership.role;
    next();
  });
