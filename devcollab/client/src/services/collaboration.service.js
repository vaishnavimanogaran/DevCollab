import api from './api.js';

const data = (response) => response.data.data;
const projectPath = (workspaceId, projectId) =>
  `/workspaces/${workspaceId}/projects/${projectId}`;

export const listComments = (workspaceId, projectId, taskId) =>
  api
    .get(`${projectPath(workspaceId, projectId)}/tasks/${taskId}/comments`)
    .then((response) => data(response).comments);
export const createComment = (workspaceId, projectId, taskId, content) =>
  api
    .post(`${projectPath(workspaceId, projectId)}/tasks/${taskId}/comments`, { content })
    .then((response) => data(response).comment);
export const listActivity = (workspaceId, projectId, taskId) =>
  api
    .get(`${projectPath(workspaceId, projectId)}/activity`, { params: { limit: 40 } })
    .then((response) => data(response).activity)
    .then((items) =>
      taskId ? items.filter((item) => String(item.task?._id) === String(taskId)) : items,
    );
export const listMessages = (workspaceId, projectId) =>
  api
    .get(`${projectPath(workspaceId, projectId)}/messages`)
    .then((response) => data(response).messages);
export const createMessage = (workspaceId, projectId, content) =>
  api
    .post(`${projectPath(workspaceId, projectId)}/messages`, { content })
    .then((response) => data(response).message);
