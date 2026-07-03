/**
 * Users Service — frontend API call functions.
 *
 * All user management HTTP calls are centralized here.
 * Components import these functions instead of calling `api` directly.
 */

import api from './api';

/**
 * Get a paginated, filterable list of users.
 * @param {{ page?, limit?, search?, role?, isActive? }} params
 * @returns {Promise<{ users, total, page, limit, totalPages }>}
 */
export async function getUsers(params = {}) {
  const { data } = await api.get('/users', { params });
  return { data: data.data, meta: data.meta };
}

/**
 * Get a single user by ID.
 * @param {string} id
 * @returns {Promise<{ user }>}
 */
export async function getUserById(id) {
  const { data } = await api.get(`/users/${id}`);
  return data.data;
}

/**
 * Change a user's role.
 * @param {string} id
 * @param {string} role
 * @returns {Promise<{ user }>}
 */
export async function updateUserRole(id, role) {
  const { data } = await api.patch(`/users/${id}/role`, { role });
  return data.data;
}

/**
 * Activate or deactivate a user account.
 * @param {string} id
 * @param {boolean} isActive
 * @returns {Promise<{ user }>}
 */
export async function updateUserStatus(id, isActive) {
  const { data } = await api.patch(`/users/${id}/status`, { isActive });
  return data.data;
}

/** Force-logout a user (invalidates all their sessions). */
export async function forceLogoutUser(id) {
  const { data } = await api.patch(`/users/${id}/force-logout`);
  return data.data;
}

/** Soft-delete a user from the portal. */
export async function deleteUser(id) {
  const { data } = await api.delete(`/users/${id}`);
  return data.data;
}

/**
 * Get a user's paginated audit log.
 * @param {string} id
 * @param {{ page?, limit? }} params
 */
export async function getUserAuditLog(id, params = {}) {
  const { data } = await api.get(`/users/${id}/audit`, { params });
  return { data: data.data, meta: data.meta };
}

/**
 * Assign or remove a manager for a user.
 * @param {string}      id
 * @param {string|null} managerId  — null removes the relationship
 */
export async function reassignManager(id, managerId) {
  const { data } = await api.patch(`/users/${id}/manager`, { managerId });
  return data.data;
}
