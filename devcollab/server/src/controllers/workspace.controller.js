import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as svc from '../services/workspace.service.js';

const dto = (ws, req) => svc.toWorkspaceDTO(ws, req.user._id);

export const create = asyncHandler(async (req, res) => {
  const ws = await svc.createWorkspace(req.user, req.body);
  sendSuccess(res, { workspace: dto(ws, req) }, 'Workspace created', 201);
});

export const list = asyncHandler(async (req, res) => {
  const workspaces = await svc.listWorkspacesForUser(req.user._id);
  sendSuccess(res, { workspaces: workspaces.map((ws) => dto(ws, req)) });
});

export const get = asyncHandler(async (req, res) =>
  sendSuccess(res, { workspace: dto(req.workspace, req) }),
);

export const update = asyncHandler(async (req, res) => {
  const ws = await svc.updateWorkspace(req.workspace, req.body);
  sendSuccess(res, { workspace: dto(ws, req) }, 'Workspace updated');
});

export const remove = asyncHandler(async (req, res) => {
  await svc.deleteWorkspace(req.workspace);
  sendSuccess(res, null, 'Workspace deleted');
});

export const members = asyncHandler(async (req, res) =>
  sendSuccess(res, { members: await svc.getMembers(req.workspace) }),
);

export const updateMember = asyncHandler(async (req, res) => {
  await svc.changeMemberRole(req.workspace, req.params.userId, req.body.role);
  sendSuccess(res, { members: await svc.getMembers(req.workspace) }, 'Role updated');
});

export const removeMember = asyncHandler(async (req, res) => {
  await svc.removeMember(req.workspace, req.params.userId);
  sendSuccess(res, null, 'Member removed');
});

export const createInvite = asyncHandler(async (req, res) => {
  const { invite, link } = await svc.createInvite(req.workspace, req.user._id, req.body);
  sendSuccess(res, { invite, link }, 'Invite created', 201);
});

export const listInvites = asyncHandler(async (req, res) =>
  sendSuccess(res, { invites: await svc.listPendingInvites(req.workspace) }),
);

export const revokeInvite = asyncHandler(async (req, res) => {
  await svc.revokeInvite(req.workspace, req.params.inviteId);
  sendSuccess(res, null, 'Invite revoked');
});

export const previewInvite = asyncHandler(async (req, res) =>
  sendSuccess(res, { invite: await svc.previewInvite(req.params.token) }),
);

export const acceptInvite = asyncHandler(async (req, res) => {
  const ws = await svc.acceptInvite(req.user, req.params.token);
  sendSuccess(res, { workspace: dto(ws, req) }, 'Joined workspace');
});
