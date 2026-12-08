import axios from 'axios';

const base = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
export const api = axios.create({
  baseURL: `${base}/v1`,
  withCredentials: true,
  headers: { 'X-Requested-With': 'gem-web' }, // CSRF header expected by the API
});
export const SOCKET_URL = base.replace(/\/api\/?$/, '');
export const errorMessage = (e, fallback = 'Something went wrong') =>
  e?.response?.data?.error || (e?.code === 'ERR_NETWORK' ? 'Cannot reach the server' : fallback);
export const fieldErrors = (e) => e?.response?.data?.details || {};
