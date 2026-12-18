import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as comments from '../services/comment.service.js';
import * as messages from '../services/message.service.js';
import {
  listActivity as getProjectActivity,
  recordActivity,
} from '../services/activity.service.js';
import * as tasks from '../services/task.service.js';
import { emitToProject } from '../sockets/index.js';

export const listComments = asyncHandler(async (req, res) => {
  const items = await comments.listComments(
    req.project,
    req.params.taskId,
    req.user._id,
    req.workspaceRole,
    req.query.limit,
  );
  sendSuccess(res, { comments: items });
});

export const createComment = asyncHandler(async (req, res) => {
  const comment = await comments.createComment({ req, content: req.body.content });
  sendSuccess(res, { comment }, 'Comment added', 201);
});

export const listMessages = asyncHandler(async (req, res) => {
  const items = await messages.listMessages(req.project, req.query.limit);
  sendSuccess(res, { messages: items });
});

export const createMessage = asyncHandler(async (req, res) => {
  const message = await messages.createMessage({ req, content: req.body.content });
  sendSuccess(res, { message }, 'Message sent', 201);
});

export const listActivity = asyncHandler(async (req, res) => {
  const items = await getProjectActivity(
    req.project,
    req.user._id,
    req.workspaceRole,
    req.query.limit,
  );
  sendSuccess(res, { activity: items });
});

export const uploadAttachment = asyncHandler(async (req, res) => {
  const task = await tasks.attachFileToTask(
    req.project,
    req.params.taskId,
    req.user._id,
    req.workspaceRole,
    req.file,
  );
  emitToProject(req.project._id, 'task:updated', {
    projectId: String(req.project._id),
    taskId: String(task._id),
  });
  await recordActivity({
    workspace: req.workspace._id,
    project: req.project._id,
    task: task._id,
    actor: req.user._id,
    type: 'task_updated',
    summary: `Attached a file to “${task.title}”`,
  });
  sendSuccess(res, { task }, 'File attached', 201);
});
