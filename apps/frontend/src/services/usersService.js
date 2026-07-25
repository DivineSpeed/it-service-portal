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
  const { data } = await api.get('users', { params });
  return { data: data.data, meta: data.meta };
}

/**
 * Get a single user by ID.
 * @param {string} id
 * @returns {Promise<{ user }>}
 */
export async function getUserById(id) {
  const { data } = await api.get(`users/${id}`);
  return data.data;
}

/**
 * Get a manager's direct reports plus the requests currently awaiting their
 * own approval — powers UserDetailDrawer's Team tab (only shown for MANAGER
 * holders).
 * @param {string} id
 * @returns {Promise<{ subordinates, pendingApprovals }>}
 */
export async function getUserTeam(id) {
  const { data } = await api.get(`users/${id}/team`);
  return data.data;
}

/**
 * Change a user's role set (User.role is Role[] — at least one required).
 * @param {string} id
 * @param {string[]} role
 * @param {boolean} [force] — confirms a downgrade that would strip active
 *   duties (assigned requests) should proceed anyway.
 * @returns {Promise<{ user }>}
 */
export async function updateUserRole(id, role, force = false) {
  const { data } = await api.patch(`users/${id}/role`, { role, ...(force && { force }) });
  return data.data;
}

/**
 * Activate or deactivate a user account.
 * @param {string} id
 * @param {boolean} isActive
 * @returns {Promise<{ user }>}
 */
export async function updateUserStatus(id, isActive) {
  const { data } = await api.patch(`users/${id}/status`, { isActive });
  return data.data;
}

/** Force-logout a user (invalidates all their sessions). */
export async function forceLogoutUser(id) {
  const { data } = await api.patch(`users/${id}/force-logout`);
  return data.data;
}

/**
 * Soft-delete a user from the portal.
 * @param {string} id
 * @param {boolean} [force] — confirms deleting a user with active duties
 *   (assigned requests) should proceed anyway.
 */
export async function deleteUser(id, force = false) {
  const { data } = await api.delete(`users/${id}`, { params: { ...(force && { force }) } });
  return data.data;
}

/**
 * Get a user's paginated audit log.
 * @param {string} id
 * @param {{ page?, limit? }} params
 */
export async function getUserAuditLog(id, params = {}) {
  const { data } = await api.get(`users/${id}/audit`, { params });
  return { data: data.data, meta: data.meta };
}

/**
 * Assign or remove a manager for a user.
 * @param {string}      id
 * @param {string|null} managerId  — null removes the relationship
 */
export async function reassignManager(id, managerId) {
  const { data } = await api.patch(`users/${id}/manager`, { managerId });
  return data.data;
}

/**
 * Set fields a real company AD may not reliably supply (fullName/department/
 * jobTitle/subsidiary/site) — the fallback for when LDAP sync leaves them
 * unset. At least one field must be provided.
 * @param {string} id
 * @param {{ fullName?, department?, jobTitle?, subsidiary?, site? }} fields
 */
export async function updateUserProfile(id, fields) {
  const { data } = await api.patch(`users/${id}/profile`, fields);
  return data.data;
}

/**
 * Fetch admin dashboard aggregate statistics.
 * Cached on the backend (60s TTL) — typically returns in <5ms on cache hit.
 * @returns {Promise<{ users: { total, active, inactive, addedThisWeek, byRole, byDepartment } }>}
 */
export async function getAdminStats(params = {}) {
  const { data } = await api.get('stats', { params });
  return data.data;
}

/**
 * Fetch all distinct department names for the filter dropdown.
 * @returns {Promise<string[]>}
 */
export async function getDepartments() {
  const { data } = await api.get('users/departments');
  return data.data.departments;
}

/**
 * Fetch all distinct subsidiary names for the filter dropdown.
 * @returns {Promise<string[]>}
 */
export async function getSubsidiaries() {
  const { data } = await api.get('/users/subsidiaries');
  return data.data.subsidiaries;
}

/**
 * Fetch all distinct site names for the filter dropdown.
 * @returns {Promise<string[]>}
 */
export async function getSites() {
  const { data } = await api.get('/users/sites');
  return data.data.sites;
}

/**
 * Fetch subsidiaries grouped with the real sites seen among their own users
 * — used by the assignment-rules "create for these sites" flow so the site
 * picker only offers sites that genuinely belong to the chosen subsidiary.
 * @returns {Promise<Array<{ subsidiary: string, sites: string[] }>>}
 */
export async function getSubsidiarySites() {
  const { data } = await api.get('/users/subsidiary-sites');
  return data.data.subsidiarySites;
}
