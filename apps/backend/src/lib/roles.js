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
