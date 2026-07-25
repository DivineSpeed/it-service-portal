/**
 * Stats Model — Prisma query helpers backing the admin dashboard aggregation.
 *
 * Generic count/groupBy/findMany wrappers only — every `where` clause (date
 * ranges, assignee scoping, status filters, etc.) is business logic and stays
 * in stats.service.js. This model exists so that service can compose its
 * Promise.all purely from named calls, never a raw prisma.* reference.
 */

import prisma from '../lib/storage/prisma.js';

export const StatsModel = {
  /** @param {object} where */
  countUsers: (where) => prisma.user.count({ where }),

  /** Role-only rows — service tallies Role[] membership in JS (a plain
   * groupBy would group by exact array value, not per-role membership).
   * @param {object} where */
  findUserRoles: (where) => prisma.user.findMany({ where, select: { role: true } }),

  /** @param {object} where */
  groupUsersByDepartment: (where) =>
    prisma.user.groupBy({
      by:      ['department'],
      where,
      _count:  { id: true },
      orderBy: { _count: { id: 'desc' } },
    }),

  /** @param {object} where */
  countRequests: (where) => prisma.request.count({ where }),

  /** @param {object} where */
  groupRequestsByStatus: (where) =>
    prisma.request.groupBy({
      by:     ['status'],
      where,
      _count: { id: true },
    }),

  /** @param {object} where */
  groupRequestsByType: (where) =>
    prisma.request.groupBy({
      by:      ['requestTypeId'],
      where,
      _count:  { id: true },
      orderBy: { _count: { id: 'desc' } },
    }),

  /** Raw submittedAt values for a date window — bucketed into a zero-filled
   * daily series in the service (buildDailyTrend).
   * @param {object} where */
  findRequestSubmittedDates: (where) => prisma.request.findMany({ where, select: { submittedAt: true } }),

  /** Name lookup for the byType breakdown — groupBy can't join a relation
   * directly, and this table is small enough to just fetch in full. */
  findAllRequestTypeNames: () => prisma.requestType.findMany({ select: { id: true, name: true } }),
};
