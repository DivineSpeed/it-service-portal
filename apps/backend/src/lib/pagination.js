/**
 * Shared Pagination Utilities
 *
 * Used by every module that exposes a paginated list endpoint.
 * Import `paginationSchema` into your query schema and `toPrismaPage`
 * into your model/service to avoid repeating this logic everywhere.
 *
 * Usage — schema:
 *   import { paginationSchema } from '../../lib/pagination.js';
 *   export const ListUsersQuerySchema = paginationSchema.extend({
 *     role: z.enum([...]).optional(),
 *   });
 *
 * Usage — Prisma:
 *   import { toPrismaPage } from '../../lib/pagination.js';
 *   prisma.user.findMany({ ...toPrismaPage(filters), where: ... });
 */

import { z } from 'zod';

// ─── Base Zod schema ──────────────────────────────────────────────────────────

/**
 * Base pagination query schema — extend this in each module.
 * Coerces string query params to numbers and sets safe defaults.
 */
export const paginationSchema = z.object({
  page:  z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ─── Prisma helper ────────────────────────────────────────────────────────────

/**
 * Converts parsed pagination params into Prisma `skip` / `take` args.
 *
 * @param {{ page: number, limit: number }} params
 * @returns {{ skip: number, take: number }}
 */
export function toPrismaPage({ page, limit }) {
  return {
    skip: (page - 1) * limit,
    take: limit,
  };
}
