import jwt from 'jsonwebtoken';
import * as ldap from '../../lib/ldap.js';
import prisma from '../../lib/prisma.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { UserModel } from '../../models/user.model.js';
import { ROLES } from '../../lib/roles.js';
import { cacheDel } from '../../lib/cache.js';
import { writeAuditLog } from '../../lib/audit.js';
import {
  LDAP_GROUPS,
  AUDIT_ACTIONS,
  ENTITY_TYPES,
  CACHE_KEYS,
  JWT_DEFAULT_EXPIRES_IN,
} from '../../lib/constants.js';

// ─── Helpers ─────────────────────────────────────────────────────────────────

// Map LDAP group CN → Prisma Role enum
function resolveRole(groups) {
  if (groups.includes(LDAP_GROUPS.IT_ADMINS)) return ROLES.IT_ADMINISTRATOR;
  if (groups.includes(LDAP_GROUPS.MANAGERS))  return ROLES.MANAGER;
  return ROLES.EMPLOYEE;
}

// ─── login ────────────────────────────────────────────────────────────────────
export async function login(cin, password) {
  // 1. Find user in LDAP by CIN
  const ldapUser = await ldap.findUserByCin(cin);
  if (!ldapUser) throw createError(401, 'Invalid credentials', ERROR_CODES.INVALID_CREDENTIALS);

  // 2. Verify password
  try {
    await ldap.bindDN(ldapUser.dn, password);
  } catch {
    throw createError(401, 'Invalid credentials', ERROR_CODES.INVALID_CREDENTIALS);
  }

  // 3. Determine role from group membership
  const groups = await ldap.getUserGroups(ldapUser.dn);
  const role = resolveRole(groups);

  // 4. Resolve manager (best-effort — null if manager hasn't logged in yet)
  let managerId = null;
  const managerUid = ldapUser.managerDN?.match(/^uid=([^,]+)/i)?.[1] ?? null;
  if (managerUid) {
    const manager = await UserModel.findByUsername(managerUid);
    managerId = manager?.id ?? null;
  }

  // 5. Upsert user in DB — shared fields object eliminates update/create repetition
  const userFields = {
    email:       ldapUser.email,
    fullName:    ldapUser.fullName,
    department:  ldapUser.department,
    jobTitle:    ldapUser.jobTitle,
    subsidiary:  ldapUser.subsidiary || null,
    site:        ldapUser.site || null,
    role,
    managerId,
    lastLoginAt: new Date(),
  };
  const user = await UserModel.upsertFromLdap(ldapUser.cin, ldapUser.uid, userFields);

  // 6. Audit log — needs full user id, so we re-fetch from DB after upsert
  //    (upsertFromLdap returns only public fields; id is included in userPublicSelect)
  await writeAuditLog({
    action:     AUDIT_ACTIONS.LOGIN,
    entityType: ENTITY_TYPES.USER,
    entityId:   user.id,
    detailsKey: 'login',
    detailsParams: { name: user.fullName },
    userId:     user.id,
  });

  // Invalidate cached distinct-value lists — LDAP upsert may have changed them
  await cacheDel(CACHE_KEYS.USER_DEPARTMENTS, CACHE_KEYS.USER_SUBSIDIARIES, CACHE_KEYS.USER_SITES);

  // 6. Check account status and get sessionVersion — one query does both.
  //    isActive: admin-controlled flag.  deletedAt: soft-delete guard.
  const account = await prisma.user.findUnique({
    where:  { id: user.id },
    select: { sessionVersion: true, isActive: true, deletedAt: true },
  });

  if (!account.isActive) {
    throw createError(401, 'Your account has been deactivated. Please contact IT support.', ERROR_CODES.ACCOUNT_INACTIVE);
  }
  if (account.deletedAt) {
    throw createError(401, 'Your account has been removed. Please contact IT support.', ERROR_CODES.ACCOUNT_DELETED);
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role, sv: account.sessionVersion },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || JWT_DEFAULT_EXPIRES_IN }
  );

  // Return the full profile shape (matches GET /auth/me) so the frontend has
  // managerId etc. immediately, without waiting for SessionGuard's next check.
  const fullUser = await UserModel.findById(user.id);

  return { token, user: fullUser };
}

// ─── getMe ────────────────────────────────────────────────────────────────────
export async function getMe(userId) {
  const user = await UserModel.findById(userId);
  if (!user) throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);
  return user;
}

// ─── logout ───────────────────────────────────────────────────────────────────

/**
 * Invalidates all active sessions for the user by incrementing sessionVersion.
 * @param {string} userId
 */
export async function logout(userId) {
  return UserModel.incrementSessionVersion(userId);
}
