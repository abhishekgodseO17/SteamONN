import axios from 'axios';

export const api = axios.create({ baseURL: '/api' });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gamevault_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function errorMessage(error) {
  const responseError = error.response?.data?.error;
  if (typeof responseError === 'string') return responseError;
  if (responseError && typeof responseError === 'object') {
    if (typeof responseError.message === 'string') return responseError.message;
    if (typeof responseError.code === 'string') return `Request failed (${responseError.code}).`;
  }
  return typeof error.message === 'string' ? error.message : 'Something went wrong. Please try again.';
}
