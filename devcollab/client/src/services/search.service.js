import api from './api.js';

export const searchWorkspace = (workspaceId, query) =>
  api
    .get(`/workspaces/${workspaceId}/search`, { params: { q: query } })
    .then((response) => response.data.data);
