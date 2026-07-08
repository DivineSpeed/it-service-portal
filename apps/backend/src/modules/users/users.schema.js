/**
 * Zod validation schemas for the Users module.
 *
 * Used by the validate() middleware to check request bodies and query params
 * before they reach the controller.
 */

import { z } from 'zod';
import { ROLES } from '../../lib/roles.js';
import { paginationSchema } from '../../lib/pagination.js';
import { USER_SORT_FIELDS, SORT_ORDERS } from '../../lib/constants.js';

// ─── Body schemas ─────────────────────────────────────────────────────────────

/** PATCH /users/:id/role */
export const UpdateRoleSchema = z.object({
  role: z.enum([ROLES.EMPLOYEE, ROLES.MANAGER, ROLES.IT_ADMINISTRATOR], {
    errorMap: () => ({ message: `Role must be one of: ${Object.values(ROLES).join(', ')}` }),
  }),
});

/** PATCH /users/:id/status */
export const UpdateStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive must be a boolean' }),
});

/** PATCH /users/:id/manager */
export const UpdateManagerSchema = z.object({
  managerId: z.string().uuid('managerId must be a valid UUID').nullable(),
});

/** Route params with a user UUID */
export const UserIdParamsSchema = z.object({
  id: z.string().uuid('id must be a valid UUID'),
});

// ─── Query schemas ────────────────────────────────────────────────────────────

/**
 * GET /users — paginated list with optional filters + sort.
 * department can be a single string or an array (repeated param).
 */
export const ListUsersQuerySchema = paginationSchema.extend({
  search:     z.string().trim().optional(),
  role:       z.enum([ROLES.EMPLOYEE, ROLES.MANAGER, ROLES.IT_ADMINISTRATOR]).optional(),
  isActive:   z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  department: z.union([z.string(), z.array(z.string())]).optional(),
  sortBy:     z.enum(USER_SORT_FIELDS).optional().default('fullName'),
  sortOrder:  z.enum(SORT_ORDERS).optional().default('asc'),
  hasManager: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});
