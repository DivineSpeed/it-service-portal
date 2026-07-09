/**
 * Shared authorization checks for the requests/catalog surface.
 */

import { DISPATCHER_TITLE } from './constants.js';
import { ROLES } from './roles.js';
import { createError } from './errors.js';

/** Dispatcher identity is the canonical AD jobTitle (exact match). */
export function isDispatcher(user) {
  return (user?.jobTitle ?? '') === DISPATCHER_TITLE;
}

export function assertDispatcher(user) {
  if (!isDispatcher(user)) {
    throw createError(403, 'Insufficient permissions');
  }
}

/** IT admins (including the dispatcher) may see inactive catalog entries. */
export function canSeeInactive(role) {
  return role === ROLES.IT_ADMINISTRATOR;
}

/** True when a catalog entity (type/category) should be hidden from this viewer. */
export function isHiddenFromViewer(entity, viewerRole) {
  return !entity.isActive && !canSeeInactive(viewerRole);
}
