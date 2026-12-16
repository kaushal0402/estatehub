import axios from 'axios';

export const isDemo = import.meta.env.MODE === 'pages';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle unauthenticated 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const isAuthenticationAttempt = /^\/?auth\/(login|register)(?:\?|$)/.test(requestUrl);
    if (error.response?.status === 401 && !isAuthenticationAttempt) {
      // A late response from a previous session must not sign out the new user.
      const token = localStorage.getItem('token');
      if (token && error.config?.headers?.Authorization === `Bearer ${token}`) {
        window.dispatchEvent(new CustomEvent('estatehub:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

// Vite removes this lazy import entirely from the API-backed build.
export default isDemo
  ? { get: async (...args) => (await import('./demoApi')).default.get(...args) }
  : api;
