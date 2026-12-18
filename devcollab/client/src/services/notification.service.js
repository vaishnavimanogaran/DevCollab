import api from './api.js';

const data = (response) => response.data.data;

export const listNotifications = () =>
  api.get('/notifications', { params: { limit: 50 } }).then((response) => data(response));
export const markRead = (notificationId) =>
  api
    .patch(`/notifications/${notificationId}/read`)
    .then((response) => data(response).notification);
export const markAllRead = () => api.patch('/notifications/read-all');
