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

/** PATCH /users/:id/role — a real multi-role set (User.role is Role[]), not a
 * single value; at least one role required, duplicates are meaningless so
 * rejected outright rather than silently deduped. */
export const UpdateRoleSchema = z.object({
  role: z.array(
    z.enum([ROLES.EMPLOYEE, ROLES.MANAGER, ROLES.IT_ADMINISTRATOR], {
      errorMap: () => ({ message: `Role must be one of: ${Object.values(ROLES).join(', ')}` }),
    }),
  ).min(1, 'At least one role is required').refine(
    (roles) => new Set(roles).size === roles.length,
    { message: 'Duplicate roles are not allowed' },
  ),
  // Confirms a downgrade that would strip active duties (assigned requests)
  // should proceed anyway — see changeUserRole's downgrade-safety guard.
  force: z.boolean().optional(),
});

/** PATCH /users/:id/status */
export const UpdateStatusSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive must be a boolean' }),
});

/** PATCH /users/:id/manager */
export const UpdateManagerSchema = z.object({
  managerId: z.string().uuid('managerId must be a valid UUID').nullable(),
});

/** PATCH /users/:id/profile — admin-set fallback for fields a real AD may not
 * reliably supply (see auth.service.js's login sync). At least one field
 * required; each is nullable so an admin can also explicitly clear one back
 * to "not set" rather than only ever being able to fill it in. */
export const UpdateProfileSchema = z.object({
  fullName:   z.string().trim().min(1).max(200).optional(),
  department: z.string().trim().min(1).max(200).nullable().optional(),
  jobTitle:   z.string().trim().min(1).max(200).nullable().optional(),
  subsidiary: z.string().trim().min(1).max(80).nullable().optional(),
  site:       z.string().trim().min(1).max(80).nullable().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided' },
);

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
  search:     z.string().trim().max(200).optional(),
  role:       z.enum([ROLES.EMPLOYEE, ROLES.MANAGER, ROLES.IT_ADMINISTRATOR]).optional(),
  isActive:   z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  department: z.union([z.string(), z.array(z.string())]).optional(),
  sortBy:     z.enum(USER_SORT_FIELDS).optional().default('fullName'),
  sortOrder:  z.enum(SORT_ORDERS).optional().default('asc'),
  hasManager: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});

/** DELETE /users/:id — confirms a delete that would strip active duties
 * (assigned requests) should proceed anyway, same as UpdateRoleSchema's
 * `force` — see deleteUser's guard. */
export const DeleteUserQuerySchema = z.object({
  force: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
});
