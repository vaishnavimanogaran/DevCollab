import api from './api.js';

const data = (response) => response.data.data;

export const listProjects = (workspaceId) =>
  api
    .get(`/workspaces/${workspaceId}/projects`)
    .then((response) => data(response).projects);
export const getProject = (workspaceId, projectId) =>
  api
    .get(`/workspaces/${workspaceId}/projects/${projectId}`)
    .then((response) => data(response).project);
export const createProject = (workspaceId, payload) =>
  api
    .post(`/workspaces/${workspaceId}/projects`, payload)
    .then((response) => data(response).project);
export const updateProject = (workspaceId, projectId, payload) =>
  api
    .patch(`/workspaces/${workspaceId}/projects/${projectId}`, payload)
    .then((response) => data(response).project);
export const deleteProject = (workspaceId, projectId) =>
  api.delete(`/workspaces/${workspaceId}/projects/${projectId}`);
