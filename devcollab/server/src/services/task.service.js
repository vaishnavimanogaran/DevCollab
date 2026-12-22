import crypto from 'node:crypto';
import path from 'node:path';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import Notification from '../models/Notification.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { ROLES } from '../utils/constants.js';
import { ensureAssigneeIsProjectMember } from './project.service.js';
import { removeUploadedFiles } from './fileStorage.service.js';
import { uploadBufferToCloudinary } from './cloudinaryStorage.service.js';

const asId = (value) => String(value?._id ?? value);
const POPULATE = [
  { path: 'assignee', select: 'name email avatar' },
  { path: 'reporter', select: 'name email avatar' },
];

export async function listTasks(project, userId, role) {
  const filter = { project: project._id };
  if (role === ROLES.DEVELOPER) filter.assignee = userId;
  return Task.find(filter).populate(POPULATE).sort({ status: 1, order: 1, createdAt: 1 });
}

export async function getTask(project, taskId, userId, role) {
  const filter = { _id: taskId, project: project._id };
  if (role === ROLES.DEVELOPER) filter.assignee = userId;
  const task = await Task.findOne(filter).populate(POPULATE);
  if (!task) throw ApiError.notFound('Task not found');
  return task;
}

export async function createTask(project, userId, payload) {
  const allowedFields = new Set([
    'title',
    'description',
    'status',
    'priority',
    'assignee',
    'labels',
    'dueDate',
  ]);
  if (Object.keys(payload).some((field) => !allowedFields.has(field))) {
    throw ApiError.badRequest('Unsupported task field');
  }
  await ensureAssigneeIsProjectMember(project, payload.assignee);
  const last = await Task.findOne({
    project: project._id,
    status: payload.status || 'Backlog',
  })
    .sort({ order: -1 })
    .select('order')
    .lean();
  const task = await Task.create({
    project: project._id,
    title: payload.title,
    description: payload.description,
    status: payload.status,
    priority: payload.priority,
    assignee: payload.assignee,
    labels: payload.labels,
    dueDate: payload.dueDate,
    completedAt: (payload.status || 'Backlog') === 'Done' ? new Date() : null,
    reporter: userId,
    order: (last?.order ?? -1) + 1,
  });
  return task.populate(POPULATE);
}

export async function updateTask(project, taskId, userId, role, payload) {
  const task = await getTask(project, taskId, userId, role);
  if (!Object.keys(payload).length) {
    throw ApiError.badRequest('Provide at least one task field to update');
  }
  if (role === ROLES.DEVELOPER) {
    if (Object.keys(payload).some((key) => key !== 'status')) {
      throw ApiError.forbidden(
        'Developers can only update the status of their own tasks',
      );
    }
  } else if (payload.assignee !== undefined) {
    await ensureAssigneeIsProjectMember(project, payload.assignee);
  }
  const editableFields = new Set([
    'title',
    'description',
    'status',
    'priority',
    'assignee',
    'labels',
    'dueDate',
  ]);
  if (Object.keys(payload).some((field) => !editableFields.has(field))) {
    throw ApiError.badRequest('Unsupported task field');
  }

  const previousStatus = task.status;
  const previousOrder = task.order;
  for (const field of [
    'title',
    'description',
    'status',
    'priority',
    'assignee',
    'labels',
    'dueDate',
  ]) {
    if (Object.hasOwn(payload, field)) task[field] = payload[field];
  }
  if (payload.status && payload.status !== previousStatus) {
    task.completedAt = payload.status === 'Done' ? new Date() : null;
    const last = await Task.findOne({
      project: project._id,
      status: payload.status,
      _id: { $ne: task._id },
    })
      .sort({ order: -1 })
      .select('order')
      .lean();
    task.order = (last?.order ?? -1) + 1;
  }
  await task.save();
  if (payload.status && payload.status !== previousStatus) {
    await Task.updateMany(
      { project: project._id, status: previousStatus, order: { $gt: previousOrder } },
      { $inc: { order: -1 } },
    );
  }
  return task.populate(POPULATE);
}

export async function deleteTask(project, taskId) {
  const task = await Task.findOneAndDelete({ _id: taskId, project: project._id });
  if (!task) throw ApiError.notFound('Task not found');
  await Promise.all([
    Comment.deleteMany({ task: task._id }),
    Notification.deleteMany({ task: task._id }),
  ]);
  await removeUploadedFiles(task.attachments);
  await Task.updateMany(
    { project: project._id, status: task.status, order: { $gt: task.order } },
    { $inc: { order: -1 } },
  );
}

export async function attachFileToTask(project, taskId, userId, role, file) {
  const task = await getTask(project, taskId, userId, role);
  if (!file) throw ApiError.badRequest('Choose a file to upload');
  const originalName = file.originalname.split(/[\\/]/).pop().slice(0, 180);
  const extension = path.extname(originalName).toLowerCase();
  const filename = file.filename || `${crypto.randomUUID()}${extension}`;
  let cloudinaryAsset;
  if (env.storageDriver === 'cloud') {
    const resourceType = file.mimetype.startsWith('image/') ? 'image' : 'raw';
    const publicId = `devcollab/attachments/${crypto.randomUUID()}${
      resourceType === 'raw' ? extension : ''
    }`;
    cloudinaryAsset = await uploadBufferToCloudinary(file.buffer, {
      publicId,
      resourceType,
    });
  }
  const attachment = {
    filename,
    originalName,
    mimetype: file.mimetype,
    size: file.size,
    url: `/uploads/${encodeURIComponent(filename)}`,
    uploadedBy: userId,
    uploadedAt: new Date(),
    ...(cloudinaryAsset && {
      publicId: cloudinaryAsset.public_id,
      resourceType: cloudinaryAsset.resource_type,
      format: cloudinaryAsset.format,
    }),
  };
  task.attachments.push(attachment);
  try {
    await task.save();
  } catch (error) {
    try {
      await removeUploadedFiles([attachment]);
    } catch (cleanupError) {
      console.error(
        'Failed to clean up an unsuccessful attachment upload:',
        cleanupError,
      );
    }
    throw error;
  }
  return task.populate(POPULATE);
}

export async function moveTask(project, taskId, userId, role, status, orderIds) {
  const task = await getTask(project, taskId, userId, role);
  if (role === ROLES.DEVELOPER && !task.assignee) {
    throw ApiError.forbidden('You can only move your own tasks');
  }

  const ids = orderIds.map(String);
  if (new Set(ids).size !== ids.length || !ids.includes(String(task._id))) {
    throw ApiError.badRequest(
      'The destination order must include this task exactly once',
    );
  }

  const destinationTasks = await Task.find({ _id: { $in: ids }, project: project._id });
  if (destinationTasks.length !== ids.length) {
    throw ApiError.badRequest('The destination order contains an invalid task');
  }
  if (
    destinationTasks.some(
      (item) => item.status !== status && String(item._id) !== String(task._id),
    )
  ) {
    throw ApiError.badRequest(
      'The destination order contains a task from another status',
    );
  }
  if (
    role === ROLES.DEVELOPER &&
    destinationTasks.some((item) => asId(item.assignee) !== String(userId))
  ) {
    throw ApiError.forbidden('You can only reorder your own tasks');
  }

  if (task.status !== status) {
    const sourceFilter = {
      project: project._id,
      status: task.status,
      _id: { $ne: task._id },
    };
    if (role === ROLES.DEVELOPER) sourceFilter.assignee = userId;
    const sourceTasks = await Task.find(sourceFilter).sort({ order: 1, createdAt: 1 });
    await Promise.all(
      sourceTasks.map((item, index) =>
        Task.updateOne({ _id: item._id }, { order: index }),
      ),
    );
  }

  await Promise.all(
    ids.map((id, index) => {
      const update = { order: index };
      if (String(id) === String(task._id) && task.status !== status) {
        update.status = status;
        update.completedAt = status === 'Done' ? new Date() : null;
      }
      return Task.updateOne({ _id: id, project: project._id }, update);
    }),
  );
  return listTasks(project, userId, role);
}
