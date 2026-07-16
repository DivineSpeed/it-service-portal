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

// Map LDAP group membership → Role[] — a real multi-role set, not a single
// value with an early return. A dual-role holder (e.g. a Head of IT) must be
// a member of BOTH the ITAdmins and Managers LDAP groups for their dual role
// to actually survive this sync — being in only one group on the next login
// would otherwise silently collapse them back to a single role.
function resolveRole(groups) {
  const roles = [];
  if (groups.includes(LDAP_GROUPS.IT_ADMINS)) roles.push(ROLES.IT_ADMINISTRATOR);
  if (groups.includes(LDAP_GROUPS.MANAGERS))  roles.push(ROLES.MANAGER);
  return roles.length ? roles : [ROLES.EMPLOYEE];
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
  let role = resolveRole(groups);

  // LDAP sync durability floor: an Employee who got auto-promoted to MANAGER
  // in-app (users.service.js's reassignManager, on being assigned direct
  // reports) would otherwise have that promotion silently reverted the next
  // time they log in, since LDAP overwrites `role` unconditionally and has
  // no idea about the in-app promotion. Union MANAGER back in whenever the
  // DB itself shows this user currently has direct reports — but never for
  // an IT admin (LDAP already grants IT_ADMINISTRATOR): those deliberately
  // keep their role untouched forever, gaining only the independent
  // "has direct reports" nav-visibility signal, never an automatic
  // AdminManager promotion.
  if (!role.includes(ROLES.MANAGER) && !role.includes(ROLES.IT_ADMINISTRATOR)) {
    const hasReports = await UserModel.hasDirectReports(ldapUser.cin);
    if (hasReports) role = [ROLES.MANAGER];
  }

  // 4. Resolve manager (best-effort — null if manager hasn't logged in yet)
  let managerId = null;
  const managerUid = ldapUser.managerDN?.match(/^uid=([^,]+)/i)?.[1] ?? null;
  if (managerUid) {
    const manager = await UserModel.findByUsername(managerUid);
    managerId = manager?.id ?? null;
  }

  // 5. Upsert user in DB. Only `email`/`cin`/`username`/password-via-bind are
  // guaranteed present in a real company AD — fullName/department/jobTitle/
  // subsidiary/site/managerId are NOT, so each is only included here (and
  // therefore only overwrites the existing DB value) when LDAP actually
  // supplied a real value this time. This lets an admin's manual override
  // (see users.service.js's updateUserProfile) stick across future logins
  // instead of silently getting nulled back out by a sparser real AD.
  // `email` is the one field confirmed always-present, so it always syncs.
  const userFields = {
    email: ldapUser.email,
    role,
    lastLoginAt: new Date(),
  };
  if (ldapUser.fullName)   userFields.fullName = ldapUser.fullName;
  if (ldapUser.department) userFields.department = ldapUser.department;
  if (ldapUser.jobTitle)   userFields.jobTitle = ldapUser.jobTitle;
  if (ldapUser.subsidiary) userFields.subsidiary = ldapUser.subsidiary;
  if (ldapUser.site)       userFields.site = ldapUser.site;
  if (managerId)           userFields.managerId = managerId;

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
