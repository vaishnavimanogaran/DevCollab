import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import Message from '../models/Message.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';
import { removeUploadedFiles } from './fileStorage.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ROLES } from '../utils/constants.js';
import { revokeProjectSockets, revokeUserFromProject } from '../sockets/index.js';

const asId = (value) => String(value?._id ?? value);

function assertWorkspaceMembers(workspace, memberIds) {
  const allowed = new Set(workspace.members.map((member) => asId(member.user)));
  if (memberIds.some((id) => !allowed.has(String(id)))) {
    throw ApiError.badRequest('Every project member must belong to this workspace');
  }
}

export async function listProjects(workspace, userId, role) {
  const filter = { workspace: workspace._id };
  if (role === ROLES.DEVELOPER) filter.members = userId;
  const projects = await Project.find(filter).sort({ updatedAt: -1 }).lean();
  if (!projects.length) return [];

  const counts = await Task.aggregate([
    { $match: { project: { $in: projects.map((project) => project._id) } } },
    {
      $group: {
        _id: '$project',
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'Done'] }, 1, 0] } },
      },
    },
  ]);
  const countByProject = new Map(counts.map((count) => [String(count._id), count]));
  return projects.map((project) => {
    const count = countByProject.get(String(project._id)) || { total: 0, completed: 0 };
    return {
      ...project,
      taskCount: count.total,
      completedTaskCount: count.completed,
      progress: count.total ? Math.round((count.completed / count.total) * 100) : 0,
    };
  });
}

export async function createProject(workspace, userId, payload) {
  const memberIds = [
    ...(payload.members ?? workspace.members.map((member) => asId(member.user))),
  ];
  assertWorkspaceMembers(workspace, memberIds);
  if (!memberIds.some((id) => String(id) === String(userId)))
    memberIds.push(String(userId));
  return Project.create({
    workspace: workspace._id,
    name: payload.name,
    description: payload.description,
    color: payload.color,
    members: [...new Set(memberIds.map(String))],
    createdBy: userId,
  });
}

export async function updateProject(project, workspace, userId, payload) {
  const previousMembers = project.members.map(asId);
  if (payload.members !== undefined) {
    assertWorkspaceMembers(workspace, payload.members);
    project.members = [...new Set(payload.members.map(String))];
    if (!project.members.some((id) => String(id) === String(userId)))
      project.members.push(userId);
  }
  for (const field of ['name', 'description', 'color']) {
    if (payload[field] !== undefined) project[field] = payload[field];
  }
  await project.save();
  if (payload.members !== undefined) {
    const removedDevelopers = previousMembers.filter((memberId) => {
      if (project.members.some((id) => asId(id) === memberId)) return false;
      return workspace.members.some(
        (member) => asId(member.user) === memberId && member.role === ROLES.DEVELOPER,
      );
    });
    await Promise.all(
      removedDevelopers.map((memberId) => revokeUserFromProject(memberId, project._id)),
    );
  }
  return project;
}

export async function deleteProject(project) {
  await revokeProjectSockets(project._id);
  const tasks = await Task.find({ project: project._id }).select('attachments').lean();
  await Promise.all([
    Task.deleteMany({ project: project._id }),
    Comment.deleteMany({ project: project._id }),
    Message.deleteMany({ project: project._id }),
    Activity.deleteMany({ project: project._id }),
    Notification.deleteMany({ project: project._id }),
  ]);
  await removeUploadedFiles(tasks.flatMap((task) => task.attachments || []));
  await project.deleteOne();
}

export async function getProjectProgress(projectId) {
  const [result] = await Task.aggregate([
    { $match: { project: projectId } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'Done'] }, 1, 0] } },
      },
    },
  ]);
  return {
    taskCount: result?.total || 0,
    completedTaskCount: result?.completed || 0,
    progress: result?.total ? Math.round((result.completed / result.total) * 100) : 0,
  };
}

export async function ensureAssigneeIsProjectMember(project, assigneeId) {
  if (assigneeId && !project.members.some((id) => String(id) === String(assigneeId))) {
    throw ApiError.badRequest('Assignee must be a member of this project');
  }
}
