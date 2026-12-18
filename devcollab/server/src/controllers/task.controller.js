import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as svc from '../services/task.service.js';
import { emitToProject } from '../sockets/index.js';
import { recordActivity } from '../services/activity.service.js';
import { createNotification } from '../services/notification.service.js';

export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, {
    tasks: await svc.listTasks(req.project, req.user._id, req.workspaceRole),
  }),
);

export const create = asyncHandler(async (req, res) => {
  const task = await svc.createTask(req.project, req.user._id, req.body);
  emitToProject(req.project._id, 'task:created', {
    projectId: String(req.project._id),
    taskId: String(task._id),
  });
  await recordActivity({
    workspace: req.workspace._id,
    project: req.project._id,
    task: task._id,
    actor: req.user._id,
    type: 'task_created',
    summary: `Created “${task.title}”`,
  });
  if (task.assignee) {
    await createNotification({
      user: task.assignee._id,
      workspace: req.workspace._id,
      project: req.project._id,
      task: task._id,
      actor: req.user._id,
      type: 'task_assigned',
      title: 'New task assigned',
      message: `You were assigned “${task.title}”`,
    });
  }
  sendSuccess(res, { task }, 'Task created', 201);
});

export const get = asyncHandler(async (req, res) => {
  const task = await svc.getTask(
    req.project,
    req.params.taskId,
    req.user._id,
    req.workspaceRole,
  );
  sendSuccess(res, { task });
});

export const update = asyncHandler(async (req, res) => {
  const before = await svc.getTask(
    req.project,
    req.params.taskId,
    req.user._id,
    req.workspaceRole,
  );
  const task = await svc.updateTask(
    req.project,
    req.params.taskId,
    req.user._id,
    req.workspaceRole,
    req.body,
  );
  const statusChanged = before.status !== task.status;
  const assigneeChanged =
    String(before.assignee?._id || before.assignee || '') !==
    String(task.assignee?._id || task.assignee || '');
  emitToProject(req.project._id, statusChanged ? 'task:moved' : 'task:updated', {
    projectId: String(req.project._id),
    taskId: String(task._id),
  });
  await recordActivity({
    workspace: req.workspace._id,
    project: req.project._id,
    task: task._id,
    actor: req.user._id,
    type: statusChanged ? 'task_moved' : 'task_updated',
    summary: statusChanged
      ? `Moved “${task.title}” to ${task.status}`
      : `Updated “${task.title}”`,
    metadata: statusChanged ? { status: task.status } : {},
  });
  if (assigneeChanged && task.assignee) {
    await createNotification({
      user: task.assignee._id,
      workspace: req.workspace._id,
      project: req.project._id,
      task: task._id,
      actor: req.user._id,
      type: 'task_assigned',
      title: 'New task assigned',
      message: `You were assigned “${task.title}”`,
    });
  }
  if (statusChanged) {
    await createNotification({
      user: task.reporter?._id || task.reporter,
      workspace: req.workspace._id,
      project: req.project._id,
      task: task._id,
      actor: req.user._id,
      type: 'status_changed',
      title: 'Task status changed',
      message: `“${task.title}” moved to ${task.status}`,
    });
  }
  sendSuccess(res, { task }, 'Task updated');
});

export const remove = asyncHandler(async (req, res) => {
  const task = await svc.getTask(
    req.project,
    req.params.taskId,
    req.user._id,
    req.workspaceRole,
  );
  await svc.deleteTask(req.project, req.params.taskId);
  emitToProject(req.project._id, 'task:deleted', {
    projectId: String(req.project._id),
    taskId: String(task._id),
  });
  await recordActivity({
    workspace: req.workspace._id,
    project: req.project._id,
    task: task._id,
    actor: req.user._id,
    type: 'task_deleted',
    summary: `Deleted “${task.title}”`,
  });
  sendSuccess(res, null, 'Task deleted');
});

export const move = asyncHandler(async (req, res) => {
  const before = await svc.getTask(
    req.project,
    req.params.taskId,
    req.user._id,
    req.workspaceRole,
  );
  const tasks = await svc.moveTask(
    req.project,
    req.params.taskId,
    req.user._id,
    req.workspaceRole,
    req.body.status,
    req.body.orderIds,
  );
  const moved = before.status !== req.body.status;
  emitToProject(req.project._id, moved ? 'task:moved' : 'task:updated', {
    projectId: String(req.project._id),
    taskId: String(before._id),
  });
  if (moved) {
    await recordActivity({
      workspace: req.workspace._id,
      project: req.project._id,
      task: before._id,
      actor: req.user._id,
      type: 'task_moved',
      summary: `Moved “${before.title}” to ${req.body.status}`,
      metadata: { status: req.body.status },
    });
    await createNotification({
      user: before.reporter?._id || before.reporter,
      workspace: req.workspace._id,
      project: req.project._id,
      task: before._id,
      actor: req.user._id,
      type: 'status_changed',
      title: 'Task status changed',
      message: `“${before.title}” moved to ${req.body.status}`,
    });
  }
  sendSuccess(res, { tasks }, 'Task moved');
});
