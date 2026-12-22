import path from 'node:path';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Workspace from '../models/Workspace.js';
import { fetchCloudinaryAsset } from '../services/cloudinaryStorage.service.js';
import { uploadDirectory } from '../config/upload.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ROLES } from '../utils/constants.js';

export const downloadAttachment = asyncHandler(async (req, res, next) => {
  const { filename } = req.params;
  const task = await Task.findOne({ 'attachments.filename': filename }).select(
    'project assignee attachments',
  );
  if (!task) throw ApiError.notFound('Attachment not found');
  const attachment = task.attachments.find((item) => item.filename === filename);
  if (!attachment) throw ApiError.notFound('Attachment not found');

  const project = await Project.findById(task.project).select('workspace members');
  if (!project) throw ApiError.notFound('Attachment not found');
  const workspace = await Workspace.findOne({
    _id: project.workspace,
    'members.user': req.user._id,
  }).select('members');
  const membership = workspace?.members.find(
    (member) => String(member.user) === String(req.user._id),
  );
  if (!membership) throw ApiError.notFound('Attachment not found');

  if (membership.role === ROLES.DEVELOPER) {
    const isProjectMember = project.members.some(
      (memberId) => String(memberId) === String(req.user._id),
    );
    if (!isProjectMember || String(task.assignee) !== String(req.user._id)) {
      throw ApiError.notFound('Attachment not found');
    }
  }

  if (attachment.publicId) {
    const file = await fetchCloudinaryAsset(
      attachment.publicId,
      attachment.resourceType || 'image',
      attachment.format,
    );
    const safeName = attachment.originalName.replace(/["\\\r\n]/g, '_');
    res.set({
      'Content-Type': attachment.mimetype || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`,
      'Content-Length': file.length,
      'Cache-Control': 'private, no-store',
    });
    res.send(file);
    return;
  }

  const filePath = path.resolve(uploadDirectory, filename);
  res.sendFile(filePath, (error) => {
    if (error) next(error);
  });
});
