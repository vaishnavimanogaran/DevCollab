import { Server } from 'socket.io';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { verifyJwt } from '../utils/token.js';
import User from '../models/User.js';
import Workspace from '../models/Workspace.js';
import Project from '../models/Project.js';
import { ROLES } from '../utils/constants.js';

let io;
const userRoom = (userId) => `user:${userId}`;
const projectRoom = (projectId) => `project:${projectId}`;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.clientUrls, credentials: true },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) throw new Error('Missing token');
      const payload = verifyJwt(token);
      socket.data.tokenExpiresAt = payload.exp ? payload.exp * 1000 : null;
      const user = await User.findById(payload.sub).select('_id name avatar');
      if (!user) throw new Error('Account not found');
      socket.data.user = { id: String(user._id), name: user.name, avatar: user.avatar };
      next();
    } catch {
      next(new Error('Authentication required'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    socket.data.projectIds = [];
    if (socket.data.tokenExpiresAt) {
      socket.data.authExpiryTimer = setTimeout(
        () => socket.disconnect(true),
        Math.max(0, socket.data.tokenExpiresAt - Date.now()),
      );
    }
    socket.join(userRoom(user.id));
    if (!env.isProd) console.log(`socket connected: ${socket.id}`);

    socket.on('project:join', async (payload = {}) => {
      try {
        const { projectId } = payload;
        if (!mongoose.isValidObjectId(projectId)) throw new Error('Invalid project');
        const project = await Project.findById(projectId).select('workspace members');
        if (!project) throw new Error('Project not found');
        const workspace = await Workspace.findOne({
          _id: project.workspace,
          'members.user': user.id,
        }).select('members');
        const membership = workspace?.members.find(
          (member) => String(member.user) === user.id,
        );
        if (!membership) throw new Error('Workspace access denied');
        const isProjectMember = project.members.some(
          (memberId) => String(memberId) === user.id,
        );
        if (membership.role === ROLES.DEVELOPER && !isProjectMember)
          throw new Error('Project access denied');

        const room = projectRoom(projectId);
        const existingSockets = await io.in(room).fetchSockets();
        const existingUsers = [
          ...new Map(
            existingSockets
              .map((item) => item.data.user)
              .filter(Boolean)
              .map((item) => [item.id, item]),
          ).values(),
        ];
        await socket.join(room);
        if (!socket.data.projectIds.includes(String(projectId))) {
          socket.data.projectIds.push(String(projectId));
        }
        socket.emit('project:online', { projectId, users: existingUsers });
        if (!existingUsers.some((item) => item.id === user.id)) {
          socket.to(room).emit('user:online', { projectId, user });
        }
      } catch (error) {
        if (
          ![
            'Invalid project',
            'Project not found',
            'Workspace access denied',
            'Project access denied',
          ].includes(error.message)
        ) {
          console.error('Socket project join failed:', error);
        }
        socket.emit('project:error', { message: 'Project access denied' });
      }
    });

    socket.on('project:leave', (payload = {}) => {
      const projectId = payload?.projectId;
      if (!socket.data.projectIds.includes(String(projectId))) return;
      void leaveProject(socket, projectId).catch((error) =>
        console.error('Socket project leave failed:', error),
      );
    });

    for (const event of ['typing:start', 'typing:stop']) {
      socket.on(event, (payload = {}) => {
        const { projectId, taskId } = payload || {};
        const id = String(projectId || '');
        if (!socket.rooms.has(projectRoom(id))) return;
        socket.to(projectRoom(id)).emit(event, {
          projectId: id,
          taskId: taskId ? String(taskId) : null,
          user,
        });
      });
    }

    socket.on('disconnect', () => {
      clearTimeout(socket.data.authExpiryTimer);
      for (const projectId of socket.data.projectIds) {
        void notifyOffline(projectId, user, socket.id).catch((error) =>
          console.error('Socket presence cleanup failed:', error),
        );
      }
      if (!env.isProd) console.log(`socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

export const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

export const emitToProject = (projectId, event, payload) => {
  if (io) io.to(projectRoom(String(projectId))).emit(event, payload);
};

export const emitToUser = (userId, event, payload) => {
  if (io) io.to(userRoom(String(userId))).emit(event, payload);
};

export async function revokeUserFromProject(userId, projectId) {
  if (!io) return;
  const room = projectRoom(String(projectId));
  const sockets = await io.in(room).fetchSockets();
  for (const remoteSocket of sockets) {
    if (remoteSocket.data.user?.id !== String(userId)) continue;
    const localSocket = io.sockets.sockets.get(remoteSocket.id);
    if (localSocket) {
      localSocket.emit('project:error', {
        message: 'Your access to this project changed.',
      });
      await leaveProject(localSocket, projectId);
    } else {
      io.in(remoteSocket.id).emit('project:error', {
        message: 'Your access to this project changed.',
      });
      await io.in(remoteSocket.id).socketsLeave(room);
    }
  }
}

export async function revokeWorkspaceProjectAccess(workspaceId, userId) {
  if (!io) return;
  const projectIds = await Project.find({ workspace: workspaceId }).distinct('_id');
  await Promise.all(
    projectIds.map((projectId) => revokeUserFromProject(userId, projectId)),
  );
}

export async function revokeProjectSockets(projectId) {
  if (!io) return;
  const room = projectRoom(String(projectId));
  const sockets = await io.in(room).fetchSockets();
  for (const remoteSocket of sockets) {
    const localSocket = io.sockets.sockets.get(remoteSocket.id);
    if (localSocket) {
      localSocket.emit('project:error', {
        message: 'This project is no longer available.',
      });
      await leaveProject(localSocket, projectId);
    } else await io.in(remoteSocket.id).socketsLeave(room);
  }
}

async function leaveProject(socket, projectId) {
  const id = String(projectId);
  socket.data.projectIds = socket.data.projectIds.filter((item) => item !== id);
  await socket.leave(projectRoom(id));
  await notifyOffline(id, socket.data.user, socket.id);
}

async function notifyOffline(projectId, user, socketId) {
  if (!io) return;
  const room = projectRoom(projectId);
  const otherSockets = await io.in(room).fetchSockets();
  if (
    !otherSockets.some(
      (socket) => socket.id !== socketId && socket.data.user?.id === user.id,
    )
  ) {
    io.to(room).emit('user:offline', { projectId, userId: user.id });
  }
}
