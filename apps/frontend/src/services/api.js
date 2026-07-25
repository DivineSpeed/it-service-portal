import axios from 'axios';
import { notifier } from './notifier';
import useAuthStore from '../store/authStore';
import { ROUTES } from '../constants/routes';
import i18n from '../i18n';

const rawApiBaseUrl = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/+$/, '');
const apiBaseUrl = /\/api$/i.test(rawApiBaseUrl)
  ? `${rawApiBaseUrl}/v1`
  : rawApiBaseUrl;

const api = axios.create({
  baseURL:      `${apiBaseUrl}/`,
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
    const isLoginRequest = url === 'auth/login' || url.endsWith('/auth/login');

    // 401 on a protected route → session expired, not a login failure
    if (status === 401 && !isLoginRequest) {
      useAuthStore.getState().logout();
      window.location.href = ROUTES.login;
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
