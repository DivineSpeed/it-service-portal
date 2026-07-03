/**
 * User Model — Prisma select shapes and query helpers.
 *
 * This is the single source of truth for:
 *   - Which User fields are safe to expose per context (select shapes)
 *   - Common User queries (query helpers)
 *
 * Rules:
 *   - Services import from here; they never write raw prisma.user calls.
 *   - Never add business logic here — that belongs in auth.service.js or
 *     the relevant module's service file.
 *   - When the Prisma schema gains a new User field, decide here which
 *     select shape(s) it belongs to, then update consumers if needed.
 */

import prisma from '../lib/prisma.js';
import { toPrismaPage } from '../lib/pagination.js';

// ─── Select Shapes ────────────────────────────────────────────────────────────

/**
 * Fields safe to embed alongside a login response.
 * Excludes internal fields (sessionVersion, isActive, audit timestamps).
 */
export const userPublicSelect = {
  id:         true,
  fullName:   true,
  email:      true,
  role:       true,
  department: true,
  jobTitle:   true,
};

/**
 * Full profile — returned to the authenticated user on /auth/me.
 * Adds identity and account-status fields on top of the public shape.
 */
export const userProfileSelect = {
  ...userPublicSelect,
  cin:            true,
  username:       true,
  isActive:       true,
  deletedAt:      true,
  lastLoginAt:    true,
  createdAt:      true,
  managerId:      true,   // needed for drawer manager tab
  sessionVersion: true,   // needed for force-logout checks
};

// ─── Query Helpers ────────────────────────────────────────────────────────────

export const UserModel = {
  /**
   * Find a user by their primary key.
   * Returns the full profile shape (safe for /me responses).
   * @param {string} id
   */
  findById: (id) =>
    prisma.user.findUnique({
      where:  { id },
      select: userProfileSelect,
    }),

  /**
   * Find a user by their CIN (national ID number).
   * @param {string} cin
   */
  findByCin: (cin) =>
    prisma.user.findUnique({
      where:  { cin },
      select: userProfileSelect,
    }),

  /**
   * Find a user by their LDAP uid (username).
   * Used to resolve manager references from LDAP DNs.
   * @param {string} username
   */
  findByUsername: (username) =>
    prisma.user.findUnique({
      where:  { username },
      select: { id: true },   // minimal — only id is needed for FK resolution
    }),

  /**
   * Create-or-update a user from LDAP data on each login.
   * The `create` block adds the immutable identity fields (cin, username);
   * everything else is shared and updated on every successful login.
   *
   * @param {string} cin
   * @param {string} username
   * @param {object} fields - mutable LDAP-sourced fields (email, fullName, etc.)
   * @returns {object} the updated user (public shape)
   */
  upsertFromLdap: (cin, username, fields) =>
    prisma.user.upsert({
      where:  { cin },
      update: fields,
      create: { cin, username, ...fields },
      select: userPublicSelect,
    }),

  // ─── Management queries (Sprint 1, Module 3) ────────────────────────────────

  /**
   * Paginated user list with optional search + filters.
   * @param {{ search?: string, role?: string, isActive?: boolean, page: number, limit: number }} filters
   */
  findMany: ({ search, role, isActive, page, limit }) =>
    prisma.user.findMany({
      where:   buildUserWhere({ search, role, isActive }),
      select:  userProfileSelect,
      orderBy: { fullName: 'asc' },
      ...toPrismaPage({ page, limit }),
    }),

  /**
   * Total count matching the same filters — used for pagination metadata.
   * @param {{ search?: string, role?: string, isActive?: boolean }} filters
   */
  count: ({ search, role, isActive }) =>
    prisma.user.count({
      where: buildUserWhere({ search, role, isActive }),
    }),

  /**
   * Update a user's role.
   * @param {string} id
   * @param {string} role
   */
  updateRole: (id, role) =>
    prisma.user.update({
      where:  { id },
      data:   { role },
      select: userProfileSelect,
    }),

  /**
   * Activate or deactivate a user account.
   * @param {string}  id
   * @param {boolean} isActive
   */
  updateStatus: (id, isActive) =>
    prisma.user.update({
      where:  { id },
      data:   { isActive },
      select: userProfileSelect,
    }),

  /**
   * Soft-delete a user — sets deletedAt to now.
   * The record remains in the DB; audit logs stay linked.
   * @param {string} id
   */
  softDelete: (id) =>
    prisma.user.update({
      where: { id },
      data:  { deletedAt: new Date() },
      select: userProfileSelect,
    }),

  /**
   * Increment sessionVersion to immediately invalidate all active JWTs.
   * Used by force-logout and the logout endpoint.
   * @param {string} id
   */
  incrementSessionVersion: (id) =>
    prisma.user.update({
      where:  { id },
      data:   { sessionVersion: { increment: 1 } },
      select: { id: true, sessionVersion: true },
    }),

  /**
   * Update the managerId for a user.
   * @param {string}      id
   * @param {string|null} managerId
   */
  updateManager: (id, managerId) =>
    prisma.user.update({
      where:  { id },
      data:   { managerId },
      select: userProfileSelect,
    }),

  /**
   * Restore a soft-deleted user (set deletedAt back to null).
   * @param {string} id
   */
  restore: (id) =>
    prisma.user.update({
      where:  { id },
      data:   { deletedAt: null },
      select: userProfileSelect,
    }),
};

// ─── Private helpers ──────────────────────────────────────────────────────────

/**
 * Builds the Prisma `where` clause shared by findMany and count.
 * Kept private — callers use UserModel methods, not raw where objects.
 */
function buildUserWhere({ search, role, isActive }) {
  return {
    deletedAt: null,
    ...(search ? {
      OR: [
        { fullName:   { contains: search, mode: 'insensitive' } },
        { email:      { contains: search, mode: 'insensitive' } },
        { cin:        { contains: search, mode: 'insensitive' } },
        { department: { contains: search, mode: 'insensitive' } },
      ],
    } : {}),
    ...(role     !== undefined ? { role }     : {}),
    ...(isActive !== undefined ? { isActive } : {}),
  };
}

