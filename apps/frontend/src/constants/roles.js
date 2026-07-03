/**
 * Shared role constants — mirrors the Prisma Role enum in schema.prisma
 * and backend/src/lib/roles.js.
 *
 * Use these instead of raw string literals anywhere roles are compared or
 * assigned: route guards, redirect maps, permission checks, etc.
 *
 * Usage:
 *   import { ROLES } from '../constants/roles';
 *   if (user.role === ROLES.MANAGER) { ... }
 */
export const ROLES = Object.freeze({
  EMPLOYEE:         'EMPLOYEE',
  MANAGER:          'MANAGER',
  IT_ADMINISTRATOR: 'IT_ADMINISTRATOR',
});

/**
 * Maps each role to its landing route after login.
 * Centralised here so LoginPage and RootRedirect stay in sync.
 *
 * @type {Record<string, string>}
 */
export const ROLE_HOME_ROUTES = Object.freeze({
  [ROLES.EMPLOYEE]:         '/employee/dashboard',
  [ROLES.MANAGER]:          '/manager/dashboard',
  [ROLES.IT_ADMINISTRATOR]: '/admin/dashboard',
});
