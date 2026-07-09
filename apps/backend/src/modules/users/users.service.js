/**
 * Users Service — business logic for user management.
 *
 * All DB access goes through UserModel (never raw prisma calls here).
 * All audit entries are written via writeAuditLog().
 */

import prisma from '../../lib/prisma.js';
import { UserModel, nonDeletedUserWhere } from '../../models/user.model.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { toPrismaPage } from '../../lib/pagination.js';
import { ROLES } from '../../lib/roles.js';
import { cacheGet, cacheSet, cacheDel, TTL } from '../../lib/cache.js';
import { writeAuditLog } from '../../lib/audit.js';
import { CACHE_KEYS, AUDIT_ACTIONS, ENTITY_TYPES } from '../../lib/constants.js';

// ─── Cache invalidation helper ────────────────────────────────────────────────

async function invalidateUserCaches() {
  await cacheDel(
    CACHE_KEYS.ADMIN_STATS,
    CACHE_KEYS.USER_DEPARTMENTS,
    CACHE_KEYS.USER_SUBSIDIARIES,
    CACHE_KEYS.USER_SITES,
  );
}

// ─── Private helpers ──────────────────────────────────────────────────────────

async function requireUser(id) {
  const user = await UserModel.findById(id);
  if (!user) throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);
  return user;
}

// ─── listUsers ────────────────────────────────────────────────────────────────

export async function listUsers(filters) {
  const { page, limit } = filters;
  const [users, total] = await Promise.all([
    UserModel.findMany(filters),
    UserModel.count(filters),
  ]);
  return { users, total, page, limit };
}

// ─── getUserById ──────────────────────────────────────────────────────────────

export async function getUserById(id) {
  return requireUser(id);
}

// ─── changeUserRole ───────────────────────────────────────────────────────────

export async function changeUserRole(adminId, targetId, newRole) {
  const target = await requireUser(targetId);
  const updated = await UserModel.updateRole(targetId, newRole);

  await writeAuditLog({
    action:     AUDIT_ACTIONS.ROLE_CHANGED,
    entityType: ENTITY_TYPES.USER,
    entityId:   targetId,
    detailsKey: 'roleChanged',
    detailsParams: { name: target.fullName, from: target.role, to: newRole },
    userId:     adminId,
  });

  await invalidateUserCaches();
  return updated;
}

// ─── changeUserStatus ─────────────────────────────────────────────────────────

export async function changeUserStatus(adminId, targetId, isActive) {
  if (adminId === targetId && !isActive) {
    throw createError(400, 'You cannot deactivate your own account', ERROR_CODES.SELF_DEACTIVATION_FORBIDDEN);
  }

  const target = await requireUser(targetId);
  const updated = await UserModel.updateStatus(targetId, isActive);

  await writeAuditLog({
    action:     isActive ? AUDIT_ACTIONS.USER_ACTIVATED : AUDIT_ACTIONS.USER_DEACTIVATED,
    entityType: ENTITY_TYPES.USER,
    entityId:   targetId,
    detailsKey: isActive ? 'userActivated' : 'userDeactivated',
    detailsParams: { name: target.fullName },
    userId:     adminId,
  });

  await invalidateUserCaches();
  return updated;
}

// ─── deleteUser ───────────────────────────────────────────────────────────────

export async function deleteUser(adminId, targetId) {
  if (adminId === targetId) {
    throw createError(400, 'You cannot delete your own account', ERROR_CODES.SELF_DELETION_FORBIDDEN);
  }

  const target = await requireUser(targetId);
  if (target.deletedAt) {
    throw createError(409, 'User is already deleted', ERROR_CODES.USER_ALREADY_DELETED);
  }

  const deleted = await UserModel.softDelete(targetId);

  await writeAuditLog({
    action:     AUDIT_ACTIONS.USER_DELETED,
    entityType: ENTITY_TYPES.USER,
    entityId:   targetId,
    detailsKey: 'userDeleted',
    detailsParams: { name: target.fullName },
    userId:     adminId,
  });

  await invalidateUserCaches();
  return deleted;
}

// ─── forceLogoutUser ──────────────────────────────────────────────────────────

export async function forceLogoutUser(adminId, targetId) {
  if (adminId === targetId) {
    throw createError(400, 'Use the normal logout endpoint to log yourself out', ERROR_CODES.SELF_LOGOUT_FORBIDDEN);
  }

  const target = await requireUser(targetId);
  await UserModel.incrementSessionVersion(targetId);

  await writeAuditLog({
    action:     AUDIT_ACTIONS.FORCE_LOGOUT,
    entityType: ENTITY_TYPES.USER,
    entityId:   targetId,
    detailsKey: 'forceLogout',
    detailsParams: { name: target.fullName },
    userId:     adminId,
  });

  await invalidateUserCaches();
  return { message: `${target.fullName} has been logged out of all active sessions` };
}

// ─── getUserAuditLog ──────────────────────────────────────────────────────────

export async function getUserAuditLog(userId, { page, limit }) {
  await requireUser(userId);

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where:   { userId },
      orderBy: { timestamp: 'desc' },
      ...toPrismaPage({ page, limit }),
    }),
    prisma.auditLog.count({ where: { userId } }),
  ]);

  return { logs, total, page, limit };
}

// ─── reassignManager ─────────────────────────────────────────────────────────

export async function reassignManager(adminId, targetId, managerId) {
  const target = await requireUser(targetId);

  if (managerId !== null) {
    const manager = await UserModel.findById(managerId);
    if (!manager) throw createError(404, 'Manager not found', ERROR_CODES.MANAGER_NOT_FOUND);
    if (manager.role !== ROLES.MANAGER) {
      throw createError(400, 'The specified user does not have the MANAGER role', ERROR_CODES.INVALID_MANAGER_ROLE);
    }
  }

  const updated = await UserModel.updateManager(targetId, managerId);

  await writeAuditLog({
    action:     managerId ? AUDIT_ACTIONS.MANAGER_ASSIGNED : AUDIT_ACTIONS.MANAGER_REMOVED,
    entityType: ENTITY_TYPES.USER,
    entityId:   targetId,
    detailsKey: managerId ? 'managerAssigned' : 'managerRemoved',
    detailsParams: { name: target.fullName },
    userId:     adminId,
  });

  await invalidateUserCaches();
  return updated;
}

// ─── restoreUser ──────────────────────────────────────────────────────────────

export async function restoreUser(adminId, targetId) {
  const target = await requireUser(targetId);
  if (!target.deletedAt) {
    throw createError(409, 'User is not deleted', ERROR_CODES.USER_NOT_DELETED);
  }

  const restored = await UserModel.restore(targetId);

  await writeAuditLog({
    action:     AUDIT_ACTIONS.USER_RESTORED,
    entityType: ENTITY_TYPES.USER,
    entityId:   targetId,
    detailsKey: 'userRestored',
    detailsParams: { name: target.fullName },
    userId:     adminId,
  });

  await invalidateUserCaches();
  return restored;
}

// ─── getDistinctDepartments ───────────────────────────────────────────────────

export async function getDistinctDepartments() {
  const cached = await cacheGet(CACHE_KEYS.USER_DEPARTMENTS);
  if (cached) return cached;

  const rows = await prisma.user.findMany({
    where:    nonDeletedUserWhere({ department: { not: null } }),
    select:   { department: true },
    distinct: ['department'],
    orderBy:  { department: 'asc' },
  });

  const departments = rows.map((r) => r.department);
  await cacheSet(CACHE_KEYS.USER_DEPARTMENTS, departments, TTL.DEPARTMENTS);
  return departments;
}

// ─── getDistinctSubsidiaries ──────────────────────────────────────────────────

export async function getDistinctSubsidiaries() {
  const cached = await cacheGet(CACHE_KEYS.USER_SUBSIDIARIES);
  if (cached) return cached;

  const rows = await prisma.user.findMany({
    where:    nonDeletedUserWhere({ subsidiary: { not: null } }),
    select:   { subsidiary: true },
    distinct: ['subsidiary'],
    orderBy:  { subsidiary: 'asc' },
  });

  const subsidiaries = rows.map((r) => r.subsidiary);
  await cacheSet(CACHE_KEYS.USER_SUBSIDIARIES, subsidiaries, TTL.SUBSIDIARIES);
  return subsidiaries;
}

// ─── getDistinctSites ─────────────────────────────────────────────────────────

export async function getDistinctSites() {
  const cached = await cacheGet(CACHE_KEYS.USER_SITES);
  if (cached) return cached;

  const rows = await prisma.user.findMany({
    where:    nonDeletedUserWhere({ site: { not: null } }),
    select:   { site: true },
    distinct: ['site'],
    orderBy:  { site: 'asc' },
  });

  const sites = rows.map((r) => r.site);
  await cacheSet(CACHE_KEYS.USER_SITES, sites, TTL.SITES);
  return sites;
}
