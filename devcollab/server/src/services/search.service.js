import Project from '../models/Project.js';
import Task from '../models/Task.js';
import { ROLES } from '../utils/constants.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function searchWorkspace(workspace, userId, role, query) {
  const expression = new RegExp(escapeRegex(query.trim()), 'i');
  const projectFilter = {
    workspace: workspace._id,
    $or: [{ name: expression }, { description: expression }],
  };
  if (role === ROLES.DEVELOPER) projectFilter.members = userId;

  const projects = await Project.find(projectFilter)
    .select('name description color workspace')
    .sort({ updatedAt: -1 })
    .limit(5)
    .lean();
  const accessibleProjects = await Project.find({
    workspace: workspace._id,
    ...(role === ROLES.DEVELOPER ? { members: userId } : {}),
  })
    .select('_id')
    .lean();
  const projectIds = accessibleProjects.map((project) => project._id);
  const taskFilter = {
    project: { $in: projectIds },
    $or: [{ title: expression }, { description: expression }, { labels: expression }],
  };
  if (role === ROLES.DEVELOPER) taskFilter.assignee = userId;
  const tasks = projectIds.length
    ? await Task.find(taskFilter)
        .select('title status priority project assignee dueDate')
        .populate('project', 'name color')
        .populate('assignee', 'name')
        .sort({ updatedAt: -1 })
        .limit(10)
        .lean()
    : [];
  return { projects, tasks };
}
