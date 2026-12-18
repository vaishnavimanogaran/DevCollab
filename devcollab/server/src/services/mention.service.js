import User from '../models/User.js';
import { ROLES } from '../utils/constants.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function resolveMentions(content, workspace, project, task = null) {
  if (!content.includes('@')) return [];
  const memberIds = workspace.members.map((member) => member.user);
  const users = await User.find({ _id: { $in: memberIds } }).select('_id name email');
  const projectMemberIds = new Set(project.members.map((member) => String(member)));
  const allowedTaskAssignee = task?.assignee
    ? String(task.assignee._id || task.assignee)
    : null;

  return users
    .filter((user) => {
      const emailMention = new RegExp(
        `(^|\\s)@${escapeRegex(user.email)}(?=$|[\\s,.!?])`,
        'i',
      );
      const nameMention = new RegExp(
        `(^|\\s)@${escapeRegex(user.name)}(?=$|[\\s,.!?])`,
        'i',
      );
      if (!emailMention.test(content) && !nameMention.test(content)) return false;
      if (!projectMemberIds.has(String(user._id))) return false;
      const membership = workspace.members.find(
        (member) => String(member.user) === String(user._id),
      );
      return (
        !task ||
        membership?.role !== ROLES.DEVELOPER ||
        (allowedTaskAssignee && allowedTaskAssignee === String(user._id))
      );
    })
    .map((user) => user._id);
}
