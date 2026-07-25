/**
 * Shared authorization checks for the requests/catalog surface.
 */

import { ROLES, userHasAllRoles } from './roles.js';
import { createError } from './api/errors.js';

/**
 * Replaces the retired jobTitle-gated "IT Dispatcher" concept — an
 * AdminManager (holds both IT_ADMINISTRATOR + MANAGER, e.g. the Heads of IT)
 * inherits every duty/page the dispatcher used to have (catalog management,
 * global request routing/assignment) but does not personally process
 * requests (see requireItAdminAssignee below — they're excluded from the
 * assignable pool). Named for this one specific combo, not a generic
 * "holds 2+ roles" check — a different dual-role pairing would need its own
 * named helper.
 */
export function isAdminManager(user) {
  return userHasAllRoles(user, [ROLES.IT_ADMINISTRATOR, ROLES.MANAGER]);
}

export function assertAdminManager(user) {
  if (!isAdminManager(user)) {
    throw createError(403, 'Insufficient permissions');
  }
}

/**
 * IT admins may see inactive catalog entries.
 * @param {string[]} userRoles — the viewer's User.role array (every call site
 *   already passes `req.user.role` / a threaded `viewerRole` holding it)
 */
export function canSeeInactive(userRoles) {
  return Array.isArray(userRoles) && userRoles.includes(ROLES.IT_ADMINISTRATOR);
}

/** True when a catalog entity (type/category) should be hidden from this viewer. */
export function isHiddenFromViewer(entity, viewerRole) {
  return !entity.isActive && !canSeeInactive(viewerRole);
}
