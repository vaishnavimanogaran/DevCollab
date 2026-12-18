import Activity from '../models/Activity.js';
import Task from '../models/Task.js';
import { ROLES } from '../utils/constants.js';
import { emitToProject } from '../sockets/index.js';

export async function recordActivity({
  workspace,
  project,
  task = null,
  actor,
  type,
  summary,
  metadata = {},
}) {
  const activity = await Activity.create({
    workspace,
    project,
    task,
    actor,
    type,
    summary,
    metadata,
  });
  emitToProject(project, 'activity:new', {
    projectId: String(project),
    taskId: task ? String(task) : null,
  });
  return activity;
}

export async function listActivity(project, userId, role, requestedLimit) {
  const limit = Math.min(Math.max(Number(requestedLimit) || 30, 1), 100);
  const filter = { project: project._id };
  if (role === ROLES.DEVELOPER) {
    const assigned = await Task.find({ project: project._id, assignee: userId }).distinct(
      '_id',
    );
    filter.task = { $in: assigned };
  }
  return Activity.find(filter)
    .populate('actor', 'name avatar')
    .populate('task', 'title')
    .sort({ createdAt: -1 })
    .limit(limit);
}
