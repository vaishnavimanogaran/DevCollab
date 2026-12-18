import api from './api.js';

export const register = (payload) =>
  api.post('/auth/register', payload).then((r) => r.data.data);
export const login = (payload) =>
  api.post('/auth/login', payload).then((r) => r.data.data);
export const me = () => api.get('/auth/me').then((r) => r.data.data.user);
export const logout = () => api.post('/auth/logout');
