import axios from 'axios';
import { notifier } from './notifier';
import useAuthStore from '../store/authStore';
import i18n from '../i18n';

const api = axios.create({
  baseURL:      import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,  // send httpOnly cookies automatically on every request
  headers: { 'Content-Type': 'application/json' },
});

// ─── Response interceptor ─────────────────────────────────────────────────────
// No request interceptor needed — cookie is sent automatically by the browser.

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status  = error.response?.status;
    const url     = error.config?.url ?? '';

    // 401 on a protected route → session expired, not a login failure
    if (status === 401 && !url.includes('/auth/login')) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
      return Promise.reject(error);
    }

    // 5xx or network error → global notification
    if (!status || status >= 500) {
      notifier.error(
        i18n.t('common:serverError.title'),
        i18n.t('common:serverError.message')
      );
    }

    return Promise.reject(error);
  }
);

export default api;
