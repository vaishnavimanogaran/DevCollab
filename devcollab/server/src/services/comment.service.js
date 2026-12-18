import Comment from '../models/Comment.js';
import { getTask } from './task.service.js';
import { resolveMentions } from './mention.service.js';
import { recordActivity } from './activity.service.js';
import { notifyMentions } from './notification.service.js';
import { emitToProject } from '../sockets/index.js';

const COMMENT_POPULATE = [
  { path: 'author', select: 'name avatar' },
  { path: 'mentions', select: 'name' },
];

export async function listComments(project, taskId, userId, role, limitValue) {
  await getTask(project, taskId, userId, role);
  const limit = Math.min(Math.max(Number(limitValue) || 50, 1), 100);
  const comments = await Comment.find({ project: project._id, task: taskId })
    .populate(COMMENT_POPULATE)
    .sort({ createdAt: -1 })
    .limit(limit);
  return comments.reverse();
}

export async function createComment({ req, content }) {
  const task = await getTask(
    req.project,
    req.params.taskId,
    req.user._id,
    req.workspaceRole,
  );
  const mentions = await resolveMentions(content, req.workspace, req.project, task);
  const comment = await Comment.create({
    workspace: req.workspace._id,
    project: req.project._id,
    task: task._id,
    author: req.user._id,
    content,
    mentions,
  });
  const populated = await comment.populate(COMMENT_POPULATE);

  emitToProject(req.project._id, 'comment:added', {
    projectId: String(req.project._id),
    taskId: String(task._id),
  });
  await recordActivity({
    workspace: req.workspace._id,
    project: req.project._id,
    task: task._id,
    actor: req.user._id,
    type: 'comment_added',
    summary: `Commented on “${task.title}”`,
  });
  await notifyMentions({
    users: mentions,
    workspace: req.workspace._id,
    project: req.project._id,
    task: task._id,
    actor: req.user._id,
    context: `You were mentioned on “${task.title}”`,
  });
  return populated;
}
