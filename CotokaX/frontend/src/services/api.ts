import axios from 'axios';

// Create central Axios instance pointing to backend
const api = axios.create({
  baseURL: '/api', // Relative path proxied by Vite in dev, works natively in prod
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auto JWT Injection Interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('cotokax_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
