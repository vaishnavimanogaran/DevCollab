import Notification from '../models/Notification.js';
import { emitToUser } from '../sockets/index.js';

export async function createNotification({
  user,
  workspace,
  project,
  task = null,
  actor,
  type,
  title,
  message,
}) {
  if (!user || String(user) === String(actor)) return null;
  const notification = await Notification.create({
    user,
    workspace,
    project,
    task,
    actor,
    type,
    title,
    message,
  });
  const populated = await notification.populate([
    { path: 'actor', select: 'name avatar' },
    { path: 'project', select: 'name' },
    { path: 'task', select: 'title' },
  ]);
  emitToUser(user, 'notification:new', populated);
  return populated;
}

export async function notifyMentions({
  users,
  workspace,
  project,
  task = null,
  actor,
  context,
}) {
  return Promise.all(
    users.map((user) =>
      createNotification({
        user,
        workspace,
        project,
        task,
        actor,
        type: 'mention',
        title: 'You were mentioned',
        message: context,
      }),
    ),
  );
}
