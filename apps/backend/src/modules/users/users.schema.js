/**
 * Zod validation schemas for the Users module.
 *
 * Used by the validate() middleware to check request bodies and query params
 * before they reach the controller.
 */

import { z } from 'zod';
import { ROLES } from '../../lib/roles.js';
import { paginationSchema } from '../../lib/pagination.js';

// ─── Body schemas ─────────────────────────────────────────────────────────────

/**
 * PATCH /users/:id/role — change a user's role.
 */
export const UpdateRoleSchema = z.object({
  role: z.enum([ROLES.EMPLOYEE, ROLES.MANAGER, ROLES.IT_ADMINISTRATOR], {
    errorMap: () => ({ message: `Role must be one of: ${Object.values(ROLES).join(', ')}` }),
  }),
});

/**
 * PATCH /users/:id/status — activate or deactivate a user account.
 */
export const UpdateStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive must be a boolean' }),
});

/**
 * PATCH /users/:id/manager — assign or remove a manager.
 * managerId: UUID of the manager, or null to remove the relationship.
 */
export const UpdateManagerSchema = z.object({
  managerId: z.string().uuid('managerId must be a valid UUID').nullable(),
});

// ─── Query schema ─────────────────────────────────────────────────────────────

/**
 * GET /users — paginated list with optional filters.
 * All params come from the query string (strings), so we coerce types.
 */
export const ListUsersQuerySchema = paginationSchema.extend({
  search:   z.string().trim().optional(),
  role:     z.enum([ROLES.EMPLOYEE, ROLES.MANAGER, ROLES.IT_ADMINISTRATOR]).optional(),
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});
