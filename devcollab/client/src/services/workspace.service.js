import api from './api.js';

const data = (r) => r.data.data;

export const list = () => api.get('/workspaces').then((r) => data(r).workspaces);
export const create = (payload) => api.post('/workspaces', payload).then((r) => data(r).workspace);
export const remove = (id) => api.delete(`/workspaces/${id}`);

export const getMembers = (id) => api.get(`/workspaces/${id}/members`).then((r) => data(r).members);
export const changeRole = (id, userId, role) =>
  api.patch(`/workspaces/${id}/members/${userId}`, { role }).then((r) => data(r).members);
export const removeMember = (id, userId) => api.delete(`/workspaces/${id}/members/${userId}`);

export const getInvites = (id) => api.get(`/workspaces/${id}/invites`).then((r) => data(r).invites);
export const createInvite = (id, payload) =>
  api.post(`/workspaces/${id}/invites`, payload).then((r) => data(r));
export const revokeInvite = (id, inviteId) => api.delete(`/workspaces/${id}/invites/${inviteId}`);

export const previewInvite = (token) => api.get(`/invites/${token}`).then((r) => data(r).invite);
export const acceptInvite = (token) =>
  api.post(`/invites/${token}/accept`).then((r) => data(r).workspace);
