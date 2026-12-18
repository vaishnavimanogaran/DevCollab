import mongoose from 'mongoose';
import Project from '../models/Project.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ROLES } from '../utils/constants.js';

export const authorizeProjectAccess = (...roles) =>
  asyncHandler(async (req, _res, next) => {
    const { projectId } = req.params;
    if (!mongoose.isValidObjectId(projectId))
      throw ApiError.badRequest('Invalid project id');

    const project = await Project.findById(projectId);
    if (!project) throw ApiError.notFound('Project not found');

    const workspace = req.workspace;
    if (workspace && String(project.workspace) !== String(workspace._id)) {
      throw ApiError.notFound('Project not found');
    }

    const membership = workspace?.members.find(
      (member) => String(member.user) === String(req.user._id),
    );
    if (!membership) throw ApiError.notFound('Project not found');

    const isProjectMember = project.members.some(
      (memberId) => String(memberId) === String(req.user._id),
    );
    if (!isProjectMember && membership.role === ROLES.DEVELOPER)
      throw ApiError.notFound('Project not found');
    if (roles.length && !roles.includes(membership.role)) {
      throw ApiError.forbidden('You do not have permission to perform this action');
    }

    req.project = project;
    req.workspaceRole = membership.role;
    next();
  });
