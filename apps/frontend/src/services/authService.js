/**
 * Auth Service — frontend API call functions for authentication.
 *
 * Centralises all auth HTTP calls here.
 * LoginPage and AppTopbar import these instead of calling `api` directly.
 *
 * Keep in sync with: apps/backend/src/modules/auth/auth.routes.js
 *   POST /api/v1/auth/login   → login()
 *   GET  /api/v1/auth/me      → getMe()
 *   POST /api/v1/auth/logout  → logout()
 */

import api from './api';

/**
 * Authenticate with CIN + password.
 * Sets an httpOnly cookie on success (handled by the browser automatically).
 * @param {{ cin: string, password: string }} credentials
 * @returns {Promise<{ user: object }>}
 */
export async function login({ cin, password }) {
  const { data: body } = await api.post('/auth/login', { cin, password });
  return body.data;   // { user }
}

/**
 * Fetch the currently authenticated user's profile.
 * @returns {Promise<object>} user
 */
export async function getMe() {
  const { data: body } = await api.get('/auth/me');
  return body.data.user;
}

/**
 * Invalidate the session cookie on the server.
 * Always resolves — ignore errors so local state is always cleared.
 */
export async function logout() {
  await api.post('/auth/logout');
}
