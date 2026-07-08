/**
 * Stats Service — cross-module aggregation for the admin dashboard.
 *
 * This is the only place allowed to query across multiple Prisma models
 * for aggregate metrics. Never add domain logic here — only counting/grouping.
 *
 * As new modules are added (requests, workstations, access), add their
 * aggregation queries here alongside the existing user stats.
 *
 * All results are cached in Redis (TTL defined in lib/cache.js).
 *
 * User counts use nonDeletedUserWhere() from user.model — same base filter
 * as the admin user list (deletedAt: null).
 */

import prisma          from '../../lib/prisma.js';
import { cacheGet, cacheSet, TTL } from '../../lib/cache.js';
import { CACHE_KEYS } from '../../lib/constants.js';
import { nonDeletedUserWhere } from '../../models/user.model.js';

// ─── getAdminStats ────────────────────────────────────────────────────────────

/**
 * Returns aggregate statistics for the admin dashboard.
 *
 * Runs all Prisma queries in parallel via Promise.all.
 * Result is cached for TTL.STATS seconds.
 *
 * Shape:
 * {
 *   users: {
 *     total, active, inactive, addedThisWeek, withoutManager,
 *     byRole:       { EMPLOYEE: n, MANAGER: n, IT_ADMINISTRATOR: n },
 *     byDepartment: [{ department, count }]   (sorted by count desc)
 *   }
 *   // Future: requests: { ... }, workstations: { ... }, access: { ... }
 * }
 */
export async function getAdminStats() {
  const cached = await cacheGet(CACHE_KEYS.ADMIN_STATS);
  if (cached) return cached;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const baseWhere    = nonDeletedUserWhere();

  const [
    total,
    active,
    inactive,
    addedThisWeek,
    withoutManager,
    byRole,
    byDepartment,
  ] = await Promise.all([
    // Total non-deleted users
    prisma.user.count({ where: baseWhere }),

    // Active users
    prisma.user.count({ where: { ...baseWhere, isActive: true  } }),

    // Inactive (deactivated) users
    prisma.user.count({ where: { ...baseWhere, isActive: false } }),

    // New users registered in the last 7 days
    prisma.user.count({ where: { ...baseWhere, createdAt: { gte: sevenDaysAgo } } }),

    // Active users with no line manager assigned
    prisma.user.count({ where: { ...baseWhere, isActive: true, managerId: null } }),

    // Breakdown by role — used for the donut chart
    prisma.user.groupBy({
      by:      ['role'],
      where:   baseWhere,
      _count:  { id: true },
    }),

    // Breakdown by department (null department users excluded) — bar chart
    prisma.user.groupBy({
      by:      ['department'],
      where:   { ...baseWhere, department: { not: null } },
      _count:  { id: true },
      orderBy: { _count: { id: 'desc' } },
    }),
  ]);

  const stats = {
    users: {
      total,
      active,
      inactive,
      addedThisWeek,
      withoutManager,
      byRole: Object.fromEntries(
        byRole.map((g) => [g.role, g._count.id])
      ),
      byDepartment: byDepartment.map((g) => ({
        department: g.department,
        count:      g._count.id,
      })),
    },
    // Sprint 2+: requests: { ... }, workstations: { ... }, access: { ... }
  };

  await cacheSet(CACHE_KEYS.ADMIN_STATS, stats, TTL.STATS);
  return stats;
}
