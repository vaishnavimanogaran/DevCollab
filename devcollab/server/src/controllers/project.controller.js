import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as svc from '../services/project.service.js';

export const list = asyncHandler(async (req, res) =>
  sendSuccess(res, {
    projects: await svc.listProjects(req.workspace, req.user._id, req.workspaceRole),
  }),
);

export const create = asyncHandler(async (req, res) => {
  const project = await svc.createProject(req.workspace, req.user._id, req.body);
  sendSuccess(
    res,
    {
      project: {
        ...project.toObject(),
        taskCount: 0,
        completedTaskCount: 0,
        progress: 0,
      },
    },
    'Project created',
    201,
  );
});

export const get = asyncHandler(async (req, res) => {
  await req.project.populate('members', 'name email avatar');
  const project = req.project.toObject();
  const progress = await svc.getProjectProgress(req.project._id);
  sendSuccess(res, { project: { ...project, ...progress } });
});

export const update = asyncHandler(async (req, res) => {
  const project = await svc.updateProject(
    req.project,
    req.workspace,
    req.user._id,
    req.body,
  );
  sendSuccess(res, { project }, 'Project updated');
});

export const remove = asyncHandler(async (req, res) => {
  await svc.deleteProject(req.project);
  sendSuccess(res, null, 'Project deleted');
});
