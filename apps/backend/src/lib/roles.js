/**
 * Shared role constants — mirrors the Prisma Role enum in schema.prisma.
 *
 * Use these instead of raw string literals anywhere roles are compared or
 * assigned: route guards, service logic, redirect maps, requireRole(), etc.
 *
 * Backend usage:
 *   import { ROLES } from '../lib/roles.js';
 *   requireRole(ROLES.IT_ADMINISTRATOR)
 *
 * Frontend equivalent: src/constants/roles.js
 */
export const ROLES = Object.freeze({
  EMPLOYEE:         'EMPLOYEE',
  MANAGER:          'MANAGER',
  IT_ADMINISTRATOR: 'IT_ADMINISTRATOR',
});

// User.role is a Role[] (a real multi-role set, e.g. the Heads of IT hold
// both IT_ADMINISTRATOR and MANAGER) — every role check goes through one of
// these instead of a raw `user.role === X` / `user.role.includes(X)`, so
// there's one place to get the "is it even an array" guard right.

/** True if the user holds the given role, among possibly several. */
export function userHasRole(user, role) {
  return Array.isArray(user?.role) && user.role.includes(role);
}

/** True if the user holds any of the given roles. */
export function userHasAnyRole(user, roles) {
  return Array.isArray(user?.role) && roles.some((r) => user.role.includes(r));
}

/** True if the user holds all of the given roles (e.g. the dual-role gate). */
export function userHasAllRoles(user, roles) {
  return Array.isArray(user?.role) && roles.every((r) => user.role.includes(r));
}

/**
 * Normalizes a raw role array before it's persisted: EMPLOYEE is dropped
 * whenever MANAGER and/or IT_ADMINISTRATOR is also present — both already
 * subsume Employee-level self-service, and there's no benefit to holding
 * EMPLOYEE alongside either (MANAGER+IT_ADMINISTRATOR together is the one
 * legitimate combo — the dual-role AdminManager — and is left untouched).
 * Used by every code path that writes User.role: changeUserRole (the Change
 * Role modal, single + bulk), reassignManager's auto-promotion, and the
 * LDAP-sync floor.
 */
export function normalizeRoles(roles) {
  if (roles.includes(ROLES.MANAGER) || roles.includes(ROLES.IT_ADMINISTRATOR)) {
    return roles.filter((r) => r !== ROLES.EMPLOYEE);
  }
  return roles;
}
