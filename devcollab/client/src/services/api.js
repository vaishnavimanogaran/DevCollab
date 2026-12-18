import axios from 'axios';

export const TOKEN_KEY = 'devcollab-token';
export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
export const setToken = (t) => {
  try {
    localStorage.setItem(TOKEN_KEY, t);
  } catch {
    /* storage unavailable */
  }
};
export const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const url = err.config?.url || '';
    const isCredentialCall = url.startsWith('/auth/login') || url.startsWith('/auth/register');
    // Expired/invalid session -> clear it and let AuthContext redirect to login
    if (status === 401 && getToken() && !isCredentialCall) {
      clearToken();
      window.dispatchEvent(new Event('devcollab:unauthorized'));
    }
    err.userMessage =
      err.response?.data?.message ||
      (err.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the API running?' : err.message) ||
      'Something went wrong';
    err.fieldErrors = Object.fromEntries(
      (err.response?.data?.details || []).filter((d) => d.field).map((d) => [d.field, d.message]),
    );
    return Promise.reject(err);
  },
);

export default api;
