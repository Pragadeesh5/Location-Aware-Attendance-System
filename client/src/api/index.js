import axios from 'axios';
import { mockAdapter } from '../mocks/adapter.js';
export const mockMode = import.meta.env.VITE_MOCK_API === 'true';
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  withCredentials: true, timeout: 20000,
  ...(mockMode ? { adapter: mockAdapter } : {})
});
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && !error.config?.url?.includes('/auth/')) {
    window.dispatchEvent(new Event('attendance:expired'));
  }
  return Promise.reject(error);
});
export function errorMessage(error) {
  const details = error.response?.data?.error?.details?.fieldErrors;
  if (details) return Object.entries(details).map(([field, messages]) => field + ': ' + messages.join(', ')).join(' · ');
  return error.response?.data?.error?.message || error.message || 'Request failed. Please retry.';
}
export async function allVenues() {
  const items = [];
  let page = 1;
  let totalPages = 1;
  do {
    const response = await api.get('/venues', { params: { page, limit: 100 } });
    items.push(...response.data.data);
    totalPages = response.data.meta.totalPages;
    page++;
  } while (page <= totalPages);
  return items;
}
