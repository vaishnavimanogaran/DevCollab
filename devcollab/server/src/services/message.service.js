import Message from '../models/Message.js';
import { resolveMentions } from './mention.service.js';
import { recordActivity } from './activity.service.js';
import { notifyMentions } from './notification.service.js';
import { emitToProject } from '../sockets/index.js';

const MESSAGE_POPULATE = [
  { path: 'sender', select: 'name avatar' },
  { path: 'mentions', select: 'name' },
];

export const listMessages = (project, limitValue) => {
  const limit = Math.min(Math.max(Number(limitValue) || 50, 1), 100);
  return Message.find({ project: project._id })
    .populate(MESSAGE_POPULATE)
    .sort({ createdAt: -1 })
    .limit(limit)
    .then((messages) => messages.reverse());
};

export async function createMessage({ req, content }) {
  const mentions = await resolveMentions(content, req.workspace, req.project);
  const message = await Message.create({
    workspace: req.workspace._id,
    project: req.project._id,
    sender: req.user._id,
    content,
    mentions,
  });
  const populated = await message.populate(MESSAGE_POPULATE);
  emitToProject(req.project._id, 'chat:message', populated);
  await recordActivity({
    workspace: req.workspace._id,
    project: req.project._id,
    actor: req.user._id,
    type: 'message_sent',
    summary: `Posted a message in ${req.project.name}`,
  });
  await notifyMentions({
    users: mentions,
    workspace: req.workspace._id,
    project: req.project._id,
    actor: req.user._id,
    context: `You were mentioned in ${req.project.name} chat`,
  });
  return populated;
}
