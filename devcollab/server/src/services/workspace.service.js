import crypto from 'node:crypto';
import Workspace from '../models/Workspace.js';
import Invite from '../models/Invite.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import Notification from '../models/Notification.js';
import Activity from '../models/Activity.js';
import Message from '../models/Message.js';
import { removeUploadedFiles } from './fileStorage.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ROLES, INVITE_TTL_MS } from '../utils/constants.js';
import { env } from '../config/env.js';
import {
  revokeProjectSockets,
  revokeUserFromProject,
  revokeWorkspaceProjectAccess,
} from '../sockets/index.js';

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const sameId = (a, b) => String(a?._id ?? a) === String(b?._id ?? b);
const countAdmins = (ws) => ws.members.filter((m) => m.role === ROLES.ADMIN).length;

export const toWorkspaceDTO = (ws, userId) => ({
  _id: ws._id,
  name: ws.name,
  description: ws.description,
  role: ws.members.find((m) => sameId(m.user, userId))?.role ?? null,
  memberCount: ws.members.length,
  createdAt: ws.createdAt,
});

export async function createWorkspace(user, { name, description }) {
  // The creator becomes the first Admin
  return Workspace.create({
    name,
    description,
    owner: user._id,
    members: [{ user: user._id, role: ROLES.ADMIN }],
  });
}

export const listWorkspacesForUser = (userId) =>
  Workspace.find({ 'members.user': userId }).sort({ createdAt: 1 });

export async function updateWorkspace(ws, { name, description }) {
  if (name !== undefined) ws.name = name;
  if (description !== undefined) ws.description = description;
  return ws.save();
}

export async function deleteWorkspace(ws) {
  const projectIds = await Project.find({ workspace: ws._id }).distinct('_id');
  await Promise.all(projectIds.map((projectId) => revokeProjectSockets(projectId)));
  const tasks = await Task.find({ project: { $in: projectIds } })
    .select('attachments')
    .lean();
  await Promise.all([
    Task.deleteMany({ project: { $in: projectIds } }),
    Comment.deleteMany({ workspace: ws._id }),
    Message.deleteMany({ workspace: ws._id }),
    Activity.deleteMany({ workspace: ws._id }),
    Notification.deleteMany({ workspace: ws._id }),
  ]);
  await removeUploadedFiles(tasks.flatMap((task) => task.attachments || []));
  await Project.deleteMany({ workspace: ws._id });
  await Invite.deleteMany({ workspace: ws._id });
  await ws.deleteOne();
}

export async function getMembers(ws) {
  await ws.populate('members.user', 'name email avatar');
  return ws.members
    .filter((m) => m.user)
    .map((m) => ({ user: m.user, role: m.role, joinedAt: m.joinedAt }));
}

export async function changeMemberRole(ws, targetUserId, role) {
  const member = ws.members.find((m) => sameId(m.user, targetUserId));
  if (!member) throw ApiError.notFound('Member not found in this workspace');
  if (member.role === ROLES.ADMIN && role !== ROLES.ADMIN && countAdmins(ws) <= 1) {
    throw ApiError.badRequest('A workspace must keep at least one Admin');
  }
  member.role = role;
  await ws.save();
  if (role === ROLES.DEVELOPER) {
    const projectIds = await Project.find({
      workspace: ws._id,
      members: { $ne: targetUserId },
    }).distinct('_id');
    await Promise.all(
      projectIds.map((projectId) => revokeUserFromProject(targetUserId, projectId)),
    );
  }
}

export async function removeMember(ws, targetUserId) {
  const member = ws.members.find((m) => sameId(m.user, targetUserId));
  if (!member) throw ApiError.notFound('Member not found in this workspace');
  if (member.role === ROLES.ADMIN && countAdmins(ws) <= 1) {
    throw ApiError.badRequest('You cannot remove the last Admin of a workspace');
  }
  ws.members = ws.members.filter((m) => !sameId(m.user, targetUserId));
  await ws.save();
  await revokeWorkspaceProjectAccess(ws._id, targetUserId);
}

// ---------- Invites ----------
export async function createInvite(ws, invitedBy, { email, role }) {
  if (email) {
    const existing = await User.findOne({ email }).select('_id');
    if (existing && ws.members.some((m) => sameId(m.user, existing._id))) {
      throw ApiError.conflict('That user is already a member of this workspace');
    }
    // Replace any older pending invite for the same email
    await Invite.updateMany(
      { workspace: ws._id, email, status: 'pending' },
      { status: 'revoked' },
    );
  }
  const token = crypto.randomBytes(32).toString('hex');
  const invite = await Invite.create({
    workspace: ws._id,
    email: email || null,
    role,
    tokenHash: hashToken(token),
    invitedBy,
    expiresAt: new Date(Date.now() + INVITE_TTL_MS),
  });
  return { invite, link: `${env.clientUrls[0]}/invite/${token}` };
}

export const listPendingInvites = (ws) =>
  Invite.find({ workspace: ws._id, status: 'pending', expiresAt: { $gt: new Date() } })
    .populate('invitedBy', 'name')
    .sort({ createdAt: -1 });

export async function revokeInvite(ws, inviteId) {
  const invite = await Invite.findOneAndUpdate(
    { _id: inviteId, workspace: ws._id, status: 'pending' },
    { status: 'revoked' },
  );
  if (!invite) throw ApiError.notFound('Invite not found');
}

const findActiveInvite = (token) =>
  Invite.findOne({
    tokenHash: hashToken(token),
    status: 'pending',
    expiresAt: { $gt: new Date() },
  });

export async function previewInvite(token) {
  const invite = await findActiveInvite(token)
    .populate('workspace', 'name')
    .populate('invitedBy', 'name');
  if (!invite || !invite.workspace)
    throw ApiError.notFound('This invite is invalid or has expired');
  return {
    workspaceName: invite.workspace.name,
    role: invite.role,
    email: invite.email,
    invitedBy: invite.invitedBy?.name ?? 'A teammate',
    expiresAt: invite.expiresAt,
  };
}

export async function acceptInvite(user, token) {
  const invite = await findActiveInvite(token);
  if (!invite) throw ApiError.notFound('This invite is invalid or has expired');
  if (invite.email && invite.email !== user.email) {
    throw ApiError.forbidden('This invite was sent to a different email address');
  }

  // Atomic claim: only one request can flip pending -> accepted (invites are single-use)
  const claimed = await Invite.findOneAndUpdate(
    { _id: invite._id, status: 'pending' },
    { status: 'accepted', acceptedBy: user._id },
  );
  if (!claimed) throw ApiError.notFound('This invite is invalid or has expired');

  // $ne guard makes the push a no-op if the user is already a member (role is not changed)
  await Workspace.updateOne(
    { _id: invite.workspace, 'members.user': { $ne: user._id } },
    { $push: { members: { user: user._id, role: invite.role, joinedAt: new Date() } } },
  );
  const ws = await Workspace.findById(invite.workspace);
  if (!ws) throw ApiError.notFound('Workspace no longer exists');
  return ws;
}
