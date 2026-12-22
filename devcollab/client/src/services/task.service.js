import api from './api.js';

const data = (response) => response.data.data;
const path = (workspaceId, projectId) =>
  `/workspaces/${workspaceId}/projects/${projectId}/tasks`;

export const listTasks = (workspaceId, projectId) =>
  api.get(path(workspaceId, projectId)).then((response) => data(response).tasks);
export const createTask = (workspaceId, projectId, payload) =>
  api.post(path(workspaceId, projectId), payload).then((response) => data(response).task);
export const updateTask = (workspaceId, projectId, taskId, payload) =>
  api
    .patch(`${path(workspaceId, projectId)}/${taskId}`, payload)
    .then((response) => data(response).task);
export const deleteTask = (workspaceId, projectId, taskId) =>
  api.delete(`${path(workspaceId, projectId)}/${taskId}`);
export const moveTask = (workspaceId, projectId, taskId, status, orderIds) =>
  api
    .post(`${path(workspaceId, projectId)}/${taskId}/move`, { status, orderIds })
    .then((response) => data(response).tasks);
export const uploadAttachment = (workspaceId, projectId, taskId, file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api
    .post(`${path(workspaceId, projectId)}/${taskId}/attachments`, formData)
    .then((response) => data(response).task);
};
export const downloadAttachment = (url) => {
  const endpoint = url.startsWith('/api/v1/') ? url.slice('/api/v1'.length) : url;
  return api.get(endpoint, { responseType: 'blob' }).then((response) => response.data);
};
