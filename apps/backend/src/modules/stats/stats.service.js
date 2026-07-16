/**
 * Stats Service — cross-module aggregation for the admin dashboard.
 *
 * This is the only place allowed to query across multiple Prisma models
 * for aggregate metrics. Never add domain logic here — only counting/grouping.
 *
 * As new modules are added (workstations, access), add their aggregation
 * queries here alongside the existing user/request stats.
 *
 * All results are cached in Redis (TTL defined in lib/cache.js).
 *
 * User counts use nonDeletedUserWhere() from user.model — same base filter
 * as the admin user list (deletedAt: null).
 */

import prisma          from '../../lib/prisma.js';
import { cacheGet, cacheSet, TTL } from '../../lib/cache.js';
import { CACHE_KEYS, REQUEST_STATUS } from '../../lib/constants.js';
import { nonDeletedUserWhere } from '../../models/user.model.js';
import { isAdminManager } from '../../lib/authz.js';
import { ROLES } from '../../lib/roles.js';

// Non-terminal statuses are the only ones that can "age" — a completed,
// rejected, or draft request sitting untouched isn't a queue backlog signal
// the same way a stalled SUBMITTED/APPROVED/IN_PROGRESS one is (mirrors the
// dispatcher queue's own row-tinting rule in requestQueueUtils.js).
const AGING_ELIGIBLE_STATUSES = [
  REQUEST_STATUS.SUBMITTED,
  REQUEST_STATUS.APPROVED,
  REQUEST_STATUS.IN_PROGRESS,
];
const AGING_WARNING_HOURS  = 48;
const AGING_CRITICAL_HOURS = 96;
const TREND_DEFAULT_DAYS   = 30;
const BY_TYPE_MAX_BARS     = 7;

/** Folds a long tail into one "Other" bucket — a real request type has no
 * inherent limit (one-off test types, deactivated experiments, etc. can pile
 * up over a project's lifetime), and a bar chart with dozens of near-empty
 * categories is unreadable regardless of how the data got that way. */
function topNWithOther(sortedEntries, n, otherLabel) {
  if (sortedEntries.length <= n) return sortedEntries;
  const top = sortedEntries.slice(0, n);
  const otherCount = sortedEntries.slice(n).reduce((sum, e) => sum + e.count, 0);
  return otherCount > 0 ? [...top, { requestType: otherLabel, count: otherCount }] : top;
}

/** Zero-filled daily count series across [from, to] (inclusive, UTC calendar
 * days) — a submitted-per-day trend needs actual zero points for quiet days,
 * not gaps, or a line chart would misleadingly connect distant points. */
function buildDailyTrend(rows, from, to) {
  const counts = new Map();
  for (const row of rows) {
    const day = row.submittedAt.toISOString().slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }

  const days = [];
  const cursor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate()));
  while (cursor <= end) {
    const key = cursor.toISOString().slice(0, 10);
    days.push({ date: key, count: counts.get(key) ?? 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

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
 *   },
 *   requests: {
 *     total, submittedThisWeek, unassigned,
 *     aging:    { warning: n, critical: n }   (disjoint buckets — 48-96h / 96h+; only SUBMITTED/APPROVED/IN_PROGRESS requests age)
 *     byStatus: { SUBMITTED: n, APPROVED: n, ... }   (DRAFT excluded everywhere — a draft isn't a real request yet)
 *     byType:   [{ requestType, count }]   (sorted by count desc)
 *     trend:    [{ date, count }]          (zero-filled daily series across the active window)
 *   }
 *   // Future: workstations: { ... }, access: { ... }
 * }
 *
 * @param {{ submittedFrom?: string, submittedTo?: string }} [filters] — when
 *   given, scopes every `requests` figure (not `users`, per the dashboard's
 *   "date range only, request stats only" design) to that submission window
 *   instead of all-time. A filtered call always computes fresh — only the
 *   unfiltered default view is cached, since arbitrary date ranges would
 *   otherwise blow the cache up into unbounded, mostly-single-use keys.
 * @param {object} user — the viewer. A regular (non-dual-role) IT admin only
 *   ever sees their own assigned requests in the queue (requests.service.js),
 *   so their `requests` half here is scoped to `assigneeId: user.id` too —
 *   otherwise a stat card can point them at a queue view that looks broken/
 *   empty. `unassigned` is dual-role-only (only a dual-role holder can act on
 *   it) and comes back `null` for a scoped viewer so the frontend can hide
 *   that card instead of showing a permanently-zero one. A dual-role holder
 *   keeps the original global view. Scoping also means only a dual-role
 *   holder's unfiltered call is cacheable — a scoped viewer always computes
 *   fresh, or they'd see whichever viewer's numbers happened to be cached first.
 */
export async function getAdminStats({ submittedFrom, submittedTo } = {}, user) {
  const hasDateFilter = Boolean(submittedFrom || submittedTo);
  const scopedToAssignee = !isAdminManager(user);
  const cacheable = !hasDateFilter && !scopedToAssignee;

  if (cacheable) {
    const cached = await cacheGet(CACHE_KEYS.ADMIN_STATS);
    if (cached) return cached;
  }

  const now          = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const warningCutoff  = new Date(now.getTime() - AGING_WARNING_HOURS * 3600000);
  const criticalCutoff = new Date(now.getTime() - AGING_CRITICAL_HOURS * 3600000);
  const baseWhere    = nonDeletedUserWhere();

  // Applied to every `requests` query below when the caller supplies a
  // range — unscoped (all-time) by default, matching prior behavior.
  const requestDateWhere = {
    ...(hasDateFilter && {
      submittedAt: {
        ...(submittedFrom && { gte: new Date(submittedFrom) }),
        ...(submittedTo && { lte: new Date(submittedTo) }),
      },
    }),
    ...(scopedToAssignee && { assigneeId: user.id }),
  };

  // The trend always needs its own bounded window (an unbounded all-time
  // daily series would be huge and mostly empty) — the caller's range if
  // given, else a default trailing 30 days.
  const trendFrom = submittedFrom ? new Date(submittedFrom) : new Date(now.getTime() - TREND_DEFAULT_DAYS * 24 * 60 * 60 * 1000);
  const trendTo   = submittedTo ? new Date(submittedTo) : now;

  const [
    total,
    active,
    inactive,
    addedThisWeek,
    withoutManager,
    userRoleRows,
    byDepartment,
    requestTotal,
    requestByStatus,
    requestByType,
    trendRows,
    submittedThisWeek,
    agingCritical,
    agingWarningOnly,
    unassigned,
    requestTypes,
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

    // Breakdown by role — used for the donut chart. Role[] means a dual-role
    // user (e.g. a Head of IT) counts toward every role they hold, not a
    // separate "combo" bucket — a plain groupBy on the array column would
    // group by exact array value instead, so this tallies in JS below.
    prisma.user.findMany({ where: baseWhere, select: { role: true } }),

    // Breakdown by department (null department users excluded) — bar chart
    prisma.user.groupBy({
      by:      ['department'],
      where:   { ...baseWhere, department: { not: null } },
      _count:  { id: true },
      orderBy: { _count: { id: 'desc' } },
    }),

    // Total requests ever submitted (DRAFT excluded — a draft isn't a real request yet)
    prisma.request.count({ where: { NOT: { status: REQUEST_STATUS.DRAFT }, ...requestDateWhere } }),

    // Breakdown by status — bar chart
    prisma.request.groupBy({
      by:     ['status'],
      where:  { NOT: { status: REQUEST_STATUS.DRAFT }, ...requestDateWhere },
      _count: { id: true },
    }),

    // Breakdown by request type — bar chart, mirrors byDepartment's pattern
    prisma.request.groupBy({
      by:     ['requestTypeId'],
      where:  { NOT: { status: REQUEST_STATUS.DRAFT }, ...requestDateWhere },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    }),

    // Raw submittedAt values for the trend window — bucketed into a
    // zero-filled daily series in JS (see buildDailyTrend) rather than a
    // raw-SQL date_trunc, matching this app's general plain-Prisma-query
    // preference; volumes here are small enough that this is cheap.
    prisma.request.findMany({
      where: {
        NOT: { status: REQUEST_STATUS.DRAFT },
        submittedAt: { gte: trendFrom, lte: trendTo },
        ...(scopedToAssignee && { assigneeId: user.id }),
      },
      select: { submittedAt: true },
    }),

    // Submitted in the last 7 days
    prisma.request.count({
      where: { submittedAt: { gte: sevenDaysAgo }, ...(scopedToAssignee && { assigneeId: user.id }) },
    }),

    // Non-terminal requests stalled 96h+ since submission
    prisma.request.count({
      where: { status: { in: AGING_ELIGIBLE_STATUSES }, submittedAt: { lte: criticalCutoff }, ...requestDateWhere },
    }),

    // Non-terminal requests stalled 48h-96h — kept disjoint from the
    // critical count above so the two figures sum to a clean total instead
    // of double-counting the same request in both buckets.
    prisma.request.count({
      where: {
        status: { in: AGING_ELIGIBLE_STATUSES },
        submittedAt: { lte: warningCutoff, gt: criticalCutoff },
        ...requestDateWhere,
      },
    }),

    // Still-live requests with no fulfillment owner (no matching assignment
    // rule at submit time) — scoped to the same non-terminal statuses as
    // aging, so a long-completed/rejected request never counts as a
    // still-needs-attention gap. Dispatcher-only: only a dispatcher can act
    // on an unassigned request, and `assigneeId: null` combined with a
    // regular admin's own `assigneeId` scope would be a contradiction (never
    // matches), so this is skipped entirely for a scoped viewer.
    scopedToAssignee
      ? Promise.resolve(null)
      : prisma.request.count({
          where: { status: { in: AGING_ELIGIBLE_STATUSES }, assigneeId: null, ...requestDateWhere },
        }),

    // Name lookup for the byType breakdown — groupBy can't join a relation
    // directly, and this table is small enough to just fetch in full.
    prisma.requestType.findMany({ select: { id: true, name: true } }),
  ]);

  const typeNameById = Object.fromEntries(requestTypes.map((rt) => [rt.id, rt.name]));

  const stats = {
    users: {
      total,
      active,
      inactive,
      addedThisWeek,
      withoutManager,
      byRole: Object.fromEntries(
        Object.values(ROLES).map((role) => [
          role,
          userRoleRows.filter((u) => u.role.includes(role)).length,
        ])
      ),
      byDepartment: byDepartment.map((g) => ({
        department: g.department,
        count:      g._count.id,
      })),
    },
    requests: {
      total: requestTotal,
      submittedThisWeek,
      unassigned,
      aging: {
        warning:  agingWarningOnly,
        critical: agingCritical,
      },
      byStatus: Object.fromEntries(
        requestByStatus.map((g) => [g.status, g._count.id])
      ),
      // Sorted desc by the groupBy's own orderBy; folded to top N + "Other"
      // — "__OTHER__" is a sentinel the frontend translates, not a display
      // string (this service never emits user-facing text directly).
      byType: topNWithOther(
        requestByType.map((g) => ({
          requestType: typeNameById[g.requestTypeId] ?? g.requestTypeId,
          count:       g._count.id,
        })),
        BY_TYPE_MAX_BARS,
        '__OTHER__',
      ),
      trend: buildDailyTrend(trendRows, trendFrom, trendTo),
    },
    // Sprint 2+: workstations: { ... }, access: { ... }
  };

  if (cacheable) {
    await cacheSet(CACHE_KEYS.ADMIN_STATS, stats, TTL.STATS);
  }
  return stats;
}
