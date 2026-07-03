/**
 * Users Service — business logic for user management.
 *
 * All DB access goes through UserModel (never raw prisma calls here).
 * All audit entries are written here alongside the mutation.
 */

import prisma from '../../lib/prisma.js';
import { UserModel } from '../../models/user.model.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { toPrismaPage } from '../../lib/pagination.js';
import { ROLES } from '../../lib/roles.js';

// ─── listUsers ────────────────────────────────────────────────────────────────

/**
 * Returns a paginated list of users matching the given filters.
 *
 * @param {{ search?, role?, isActive?, page, limit }} filters
 * @returns {{ users, total, page, limit, totalPages }}
 */
export async function listUsers(filters) {
  const { page, limit } = filters;

  const [users, total] = await Promise.all([
    UserModel.findMany(filters),
    UserModel.count(filters),
  ]);

  return { users, total, page, limit };
}

// ─── getUserById ──────────────────────────────────────────────────────────────

/**
 * Returns a single user profile or throws 404.
 * @param {string} id
 */
export async function getUserById(id) {
  const user = await UserModel.findById(id);
  if (!user) throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);
  return user;
}

// ─── changeUserRole ───────────────────────────────────────────────────────────

/**
 * Changes a user's role and writes an AuditLog entry.
 *
 * @param {string} adminId   - ID of the IT admin performing the change
 * @param {string} targetId  - ID of the user being modified
 * @param {string} newRole   - New role value (from ROLES constants)
 */
export async function changeUserRole(adminId, targetId, newRole) {
  const target = await UserModel.findById(targetId);
  if (!target) throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);

  const updated = await UserModel.updateRole(targetId, newRole);

  await prisma.auditLog.create({
    data: {
      action:     'ROLE_CHANGED',
      entityType: 'User',
      entityId:   targetId,
      details:    `Role changed from ${target.role} to ${newRole}`,
      userId:     adminId,
    },
  });

  return updated;
}

// ─── changeUserStatus ─────────────────────────────────────────────────────────

/**
 * Activates or deactivates a user account and writes an AuditLog entry.
 * An admin cannot deactivate their own account.
 *
 * @param {string}  adminId    - ID of the IT admin performing the change
 * @param {string}  targetId   - ID of the user being modified
 * @param {boolean} isActive   - New status
 */
export async function changeUserStatus(adminId, targetId, isActive) {
  if (adminId === targetId && !isActive) {
    throw createError(400, 'You cannot deactivate your own account', ERROR_CODES.SELF_DEACTIVATION_FORBIDDEN);
  }

  const target = await UserModel.findById(targetId);
  if (!target) throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);

  const updated = await UserModel.updateStatus(targetId, isActive);

  await prisma.auditLog.create({
    data: {
      action:     isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      entityType: 'User',
      entityId:   targetId,
      details:    `${target.fullName} was ${isActive ? 'activated' : 'deactivated'}`,
      userId:     adminId,
    },
  });

  return updated;
}

// ─── deleteUser ───────────────────────────────────────────────────────────────

/**
 * Soft-deletes a user from the portal database.
 * The user record remains (audit logs stay intact); the account is permanently
 * blocked at login. Cannot delete yourself.
 *
 * @param {string} adminId   - ID of the IT admin performing the deletion
 * @param {string} targetId  - ID of the user to delete
 */
export async function deleteUser(adminId, targetId) {
  if (adminId === targetId) {
    throw createError(400, 'You cannot delete your own account', ERROR_CODES.SELF_DELETION_FORBIDDEN);
  }

  const target = await UserModel.findById(targetId);
  if (!target)             throw createError(404, 'User not found',        ERROR_CODES.USER_NOT_FOUND);
  if (target.deletedAt)    throw createError(409, 'User is already deleted', ERROR_CODES.USER_ALREADY_DELETED);

  const deleted = await UserModel.softDelete(targetId);

  await prisma.auditLog.create({
    data: {
      action:     'USER_DELETED',
      entityType: 'User',
      entityId:   targetId,
      details:    `${target.fullName} was soft-deleted from the portal`,
      userId:     adminId,
    },
  });

  return deleted;
}

// ─── forceLogoutUser ──────────────────────────────────────────────────────────

/**
 * Immediately invalidates all active sessions for a user by incrementing
 * their sessionVersion. Any JWT issued before this moment is rejected on
 * next request.
 *
 * @param {string} adminId   - ID of the IT admin performing the action
 * @param {string} targetId  - ID of the user to force-logout
 */
export async function forceLogoutUser(adminId, targetId) {
  if (adminId === targetId) {
    throw createError(400, 'Use the normal logout endpoint to log yourself out', ERROR_CODES.SELF_LOGOUT_FORBIDDEN);
  }

  const target = await UserModel.findById(targetId);
  if (!target) throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);

  await UserModel.incrementSessionVersion(targetId);

  await prisma.auditLog.create({
    data: {
      action:     'FORCE_LOGOUT',
      entityType: 'User',
      entityId:   targetId,
      details:    `${target.fullName} was force-logged out`,
      userId:     adminId,
    },
  });

  return { message: `${target.fullName} has been logged out of all active sessions` };
}

// ─── getUserAuditLog ──────────────────────────────────────────────────────────

/**
 * Returns a paginated audit log for a specific user.
 * Ordered most-recent-first.
 *
 * @param {string} userId    - ID of the user whose log to fetch
 * @param {{ page: number, limit: number }} pagination
 */
export async function getUserAuditLog(userId, { page, limit }) {
  const target = await UserModel.findById(userId);
  if (!target) throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);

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

/**
 * Assigns or removes the manager relationship for a user.
 * If managerId is provided, validates that the target manager exists and
 * has the MANAGER role.
 *
 * @param {string}      adminId    - ID of the IT admin performing the change
 * @param {string}      targetId   - ID of the user being updated
 * @param {string|null} managerId  - UUID of the new manager, or null to remove
 */
export async function reassignManager(adminId, targetId, managerId) {
  const target = await UserModel.findById(targetId);
  if (!target) throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);

  if (managerId !== null) {
    const manager = await UserModel.findById(managerId);
    if (!manager) throw createError(404, 'Manager not found', ERROR_CODES.MANAGER_NOT_FOUND);
    if (manager.role !== ROLES.MANAGER) {
      throw createError(400, 'The specified user does not have the MANAGER role', ERROR_CODES.INVALID_MANAGER_ROLE);
    }
  }

  const updated = await UserModel.updateManager(targetId, managerId);

  await prisma.auditLog.create({
    data: {
      action:     managerId ? 'MANAGER_ASSIGNED' : 'MANAGER_REMOVED',
      entityType: 'User',
      entityId:   targetId,
      details:    managerId
        ? `Manager assigned for ${target.fullName}`
        : `Manager removed for ${target.fullName}`,
      userId:     adminId,
    },
  });

  return updated;
}

// ─── restoreUser ──────────────────────────────────────────────────────────────

/**
 * Restores a soft-deleted user (sets deletedAt to null).
 * @param {string} adminId
 * @param {string} targetId
 */
export async function restoreUser(adminId, targetId) {
  // B1 fix: use UserModel.findById instead of raw prisma (SoC)
  const target = await UserModel.findById(targetId);
  if (!target)           throw createError(404, 'User not found',     ERROR_CODES.USER_NOT_FOUND);
  if (!target.deletedAt) throw createError(409, 'User is not deleted', ERROR_CODES.USER_NOT_DELETED);

  const restored = await UserModel.restore(targetId);

  await prisma.auditLog.create({
    data: {
      action:     'USER_RESTORED',
      entityType: 'User',
      entityId:   targetId,
      details:    `${target.fullName} was restored`,
      userId:     adminId,
    },
  });

  return restored;
}
