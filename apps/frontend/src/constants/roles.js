/**
 * Shared role constants — mirrors the Prisma Role enum in schema.prisma
 * and backend/src/lib/roles.js.
 *
 * User.role is a real multi-role *set* (Role[]) — a user can hold more than
 * one (e.g. the Heads of IT hold both IT_ADMINISTRATOR and MANAGER). Use the
 * helpers below instead of raw `user.role === X` / array-as-object-key
 * lookups anywhere roles are compared or assigned: route guards, redirect
 * maps, permission checks, etc.
 *
 * Usage:
 *   import { ROLES, hasRole } from '../constants/roles';
 *   if (hasRole(user.role, ROLES.MANAGER)) { ... }
 */
import { ROUTES } from './routes';

export const ROLES = Object.freeze({
  EMPLOYEE:         'EMPLOYEE',
  MANAGER:          'MANAGER',
  IT_ADMINISTRATOR: 'IT_ADMINISTRATOR',
});

/** True if the role set includes the given role. */
export function hasRole(roles, role) {
  const list = Array.isArray(roles) ? roles : [roles];
  return list.includes(role);
}

/** True if the role set includes every given role (e.g. the dual-role check). */
export function hasAllRoles(roles, requiredRoles) {
  const list = Array.isArray(roles) ? roles : [roles];
  return requiredRoles.every((r) => list.includes(r));
}

/** True if the role set includes any of the given roles. */
export function hasAnyRole(roles, candidateRoles) {
  const list = Array.isArray(roles) ? roles : [roles];
  return candidateRoles.some((r) => list.includes(r));
}

// Precedence used wherever exactly one role must drive a decision that can't
// itself express multiple roles (avatar color, post-login home route) — most
// senior/privileged role wins.
const ROLE_PRECEDENCE = [ROLES.IT_ADMINISTRATOR, ROLES.MANAGER, ROLES.EMPLOYEE];

/** Resolves a role set down to one "primary" role. Tolerates a stray scalar
 * (e.g. a hardcoded ROLES.MANAGER passed for a preview avatar). */
export function resolvePrimaryRole(roles) {
  const list = Array.isArray(roles) ? roles : [roles];
  return ROLE_PRECEDENCE.find((r) => list.includes(r)) ?? ROLES.EMPLOYEE;
}

/**
 * Maps each role to its landing route after login.
 * Centralised here so LoginPage and RootRedirect stay in sync.
 *
 * @type {Record<string, string>}
 */
export const ROLE_HOME_ROUTES = Object.freeze({
  [ROLES.EMPLOYEE]:         ROUTES.employee.requests,
  [ROLES.MANAGER]:          ROUTES.manager.approvals,
  [ROLES.IT_ADMINISTRATOR]: ROUTES.admin.dashboard,
});

/** Resolves a role set to its post-login home route (dual-role holders land
 * on the Admin home, per ROLE_PRECEDENCE). */
export function resolveHomeRoute(roles) {
  return ROLE_HOME_ROUTES[resolvePrimaryRole(roles)] ?? null;
}

/** AdminManagers (Heads of IT) — hold both IT_ADMINISTRATOR and MANAGER,
 * inheriting the retired dispatcher's routing/catalog-management duties on
 * top of their Manager pages. Named for this one specific combo, not a
 * generic "holds 2+ roles" check. */
export function isAdminManager(roles) {
  return hasAllRoles(roles, [ROLES.IT_ADMINISTRATOR, ROLES.MANAGER]);
}

/**
 * Echoes the backend's own normalization (`lib/roles.js`'s `normalizeRoles`)
 * immediately, in a role picker — EMPLOYEE never coexists with MANAGER/
 * IT_ADMINISTRATOR (both already subsume Employee-level self-service) — so
 * the admin sees the true end-state right away instead of being surprised
 * after saving. Used by RoleChangeModal and BulkActionBar's role pickers.
 */
export function normalizeRoles(roles) {
  return hasAnyRole(roles, [ROLES.MANAGER, ROLES.IT_ADMINISTRATOR])
    ? roles.filter((r) => r !== ROLES.EMPLOYEE)
    : roles;
}
