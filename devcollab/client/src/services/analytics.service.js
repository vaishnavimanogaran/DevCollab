import api from './api.js';

export const getWorkspaceAnalytics = (workspaceId) =>
  api
    .get(`/workspaces/${workspaceId}/analytics`)
    .then((response) => response.data.data.analytics);
