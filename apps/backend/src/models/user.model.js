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

import prisma from '../lib/storage/prisma.js';
import { toPrismaPage } from '../lib/pagination.js';
import { USER_SORT_FIELDS } from '../lib/constants.js';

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
  subsidiary: true,
  site:       true,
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
  manager:        { select: { id: true, fullName: true, isActive: true } }, // for self-service Profile modal, and isActive rides along for the submit-time MANAGER_INACTIVE guard (N11g) — a plain managerId isn't displayable, and GET /users (which resolves it elsewhere) is admin-only
  sessionVersion: true,   // needed for force-logout checks
  signatureImage: true,   // reusable default signature — pre-fills SignaturePad
  // Rides free on the existing login/`/auth/me` query — no extra round-trip.
  // Gates Approvals/History/My Team nav visibility for an IT_ADMINISTRATOR-
  // only viewer in AdminLayout, independent of role/isAdminManager (8N/N3).
  _count:         { select: { subordinates: true } },
};

/**
 * Minimal select for JWT session validation in auth middleware.
 */
export const userSessionSelect = {
  id:             true,
  role:           true,
  jobTitle:       true, // needed for dispatcher identity (and other title-based guards)
  isActive:       true,
  deletedAt:      true,
  sessionVersion: true,
  signatureImage: true, // needed at submit/approve time to snapshot the current default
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
   * Load only the fields needed to validate an active JWT session.
   * @param {string} id
   */
  findForSession: (id) =>
    prisma.user.findUnique({
      where:  { id },
      select: userSessionSelect,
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
   * Clears managerId on every user currently pointing at this manager —
   * nobody should have a non-manager as their manager. Called from
   * changeUserRole (users.service.js) whenever MANAGER is removed from
   * someone's role, regardless of why they had direct reports in the first
   * place (auto-promotion or a manual Change-Role-modal grant).
   * @param {string} managerId
   */
  clearManagerFor: (managerId) =>
    prisma.user.updateMany({
      where: { managerId },
      data:  { managerId: null },
    }),

  /**
   * List a manager's direct reports — used by UserDetailDrawer's Team tab
   * (N11e) alongside their pending-approvals count/list.
   * @param {string} managerId
   */
  findSubordinates: (managerId) =>
    prisma.user.findMany({
      where:   { managerId, deletedAt: null },
      select:  { id: true, fullName: true, email: true, jobTitle: true, isActive: true },
      orderBy: { fullName: 'asc' },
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
   *   May omit fullName/department/jobTitle/subsidiary/site entirely when LDAP
   *   didn't supply a value this login, so `update` leaves whatever is already
   *   in the DB untouched. `fullName` is the one exception that needs a value
   *   on first creation regardless (the column is required) — falls back to
   *   the username, which unlike fullName is always guaranteed.
   * @param {object} [createOnlyFields] - fields that seed the DB row on first
   *   creation only (role, managerId) and are never re-applied on subsequent
   *   logins — from that point on, the app (changeUserRole/reassignManager)
   *   is the sole owner of these two fields.
   * @returns {object} the updated user (public shape)
   */
  upsertFromLdap: (cin, username, fields, createOnlyFields = {}) =>
    prisma.user.upsert({
      where:  { cin },
      update: fields,
      create: { cin, username, fullName: username, ...fields, ...createOnlyFields },
      select: userPublicSelect,
    }),

  /**
   * Set the user's reusable default signature (object-storage URL). Called
   * whenever someone draws a new signature — redrawing always updates the
   * default (see Phase 6F5 signatures module).
   */
  setSignatureImage: (id, signatureImage) =>
    prisma.user.update({
      where:  { id },
      data:   { signatureImage },
      select: { id: true, signatureImage: true },
    }),

  // ─── Management queries (Sprint 1, Module 3) ────────────────────────────────

  /**
   * Paginated user list with optional search + filters + sort.
   * @param {{ search?, role?, isActive?, department?, sortBy?, sortOrder?, page, limit }} filters
   */
  findMany: ({ search, role, isActive, department, hasManager, sortBy = 'fullName', sortOrder = 'asc', page, limit }) =>
    prisma.user.findMany({
      where:   buildUserWhere({ search, role, isActive, department, hasManager }),
      select:  userProfileSelect,
      orderBy: buildOrderBy(sortBy, sortOrder),
      ...toPrismaPage({ page, limit }),
    }),

  /**
   * Total count matching the same filters — used for pagination metadata.
   * @param {{ search?, role?, isActive?, department? }} filters
   */
  count: ({ search, role, isActive, department, hasManager }) =>
    prisma.user.count({
      where: buildUserWhere({ search, role, isActive, department, hasManager }),
    }),

  /**
   * Update a user's role set.
   * @param {string} id
   * @param {string[]} roles
   */
  updateRole: (id, roles) =>
    prisma.user.update({
      where:  { id },
      data:   { role: roles },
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
   * Admin-set fallback for fields a real company AD may not reliably supply
   * (fullName/department/jobTitle/subsidiary/site) — see auth.service.js's
   * login sync, which now only overwrites these from LDAP when LDAP actually
   * has a value, specifically so this admin-set value survives future logins.
   * @param {string} id
   * @param {{ fullName?, department?, jobTitle?, subsidiary?, site? }} fields
   */
  updateProfile: (id, fields) =>
    prisma.user.update({
      where:  { id },
      data:   fields,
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

  /**
   * Minimal account-status fields, re-checked right after LDAP bind on every
   * login (isActive: admin-controlled flag; deletedAt: soft-delete guard).
   * @param {string} id
   */
  findAccountStatus: (id) =>
    prisma.user.findUnique({
      where:  { id },
      select: { sessionVersion: true, isActive: true, deletedAt: true },
    }),

  /**
   * Distinct non-null values for one flat User field (department/subsidiary/
   * site), sorted — powers the three GET /users/{field} dropdown endpoints.
   * @param {'department'|'subsidiary'|'site'} field
   */
  findDistinctValues: (field) =>
    prisma.user.findMany({
      where:    nonDeletedUserWhere({ [field]: { not: null } }),
      select:   { [field]: true },
      distinct: [field],
      orderBy:  { [field]: 'asc' },
    }),

  /**
   * Every (subsidiary, site) pair actually seen among real users, sorted —
   * the service groups this into { subsidiary, sites[] } per subsidiary.
   */
  findDistinctSubsidiarySites: () =>
    prisma.user.findMany({
      where:    nonDeletedUserWhere({ subsidiary: { not: null }, site: { not: null } }),
      select:   { subsidiary: true, site: true },
      distinct: ['subsidiary', 'site'],
      orderBy:  [{ subsidiary: 'asc' }, { site: 'asc' }],
    }),
};

// ─── Shared filters ───────────────────────────────────────────────────────────

/**
 * Base Prisma filter for non-deleted users.
 * Shared by list queries, department lookups, and stats aggregation.
 * @param {object} [extra] — additional where conditions
 */
export function nonDeletedUserWhere(extra = {}) {
  return { deletedAt: null, ...extra };
}

// ─── Private helpers ──────────────────────────────────────────────────────────

/**
 * Builds the Prisma `where` clause shared by findMany and count.
 */
function buildUserWhere({ search, role, isActive, department, hasManager }) {
  return nonDeletedUserWhere({
    ...(search ? {
      OR: [
        { fullName:   { contains: search, mode: 'insensitive' } },
        { email:      { contains: search, mode: 'insensitive' } },
        { cin:        { contains: search, mode: 'insensitive' } },
        { department: { contains: search, mode: 'insensitive' } },
      ],
    } : {}),
    // role is now a Role[] column — filtering by one role value means "does
    // this user's set include it" (Prisma's array `has`), not exact equality.
    ...(role       !== undefined ? { role: { has: role } } : {}),
    ...(isActive   !== undefined ? { isActive } : {}),
    ...(hasManager === true  ? { managerId: { not: null } } : {}),
    ...(hasManager === false ? { managerId: null } : {}),
    ...(department !== undefined ? {
      department: Array.isArray(department)
        ? { in: department }
        : department,
    } : {}),
  });
}

/**
 * Maps a sortBy key + direction to a Prisma orderBy clause.
 * sortBy is validated upstream (ListUsersQuerySchema / USER_SORT_FIELDS).
 * Nullable fields (lastLoginAt, department) sort nulls last.
 */
function buildOrderBy(sortBy, sortOrder) {
  const field = USER_SORT_FIELDS.includes(sortBy) ? sortBy : 'fullName';
  const dir   = sortOrder === 'desc' ? 'desc' : 'asc';

  switch (field) {
    case 'lastLoginAt':
      return { lastLoginAt: { sort: dir, nulls: 'last' } };
    case 'department':
      // Secondary sort by name so users within a dept are alphabetical
      return [{ department: { sort: dir, nulls: 'last' } }, { fullName: 'asc' }];
    default:
      return { [field]: dir };
  }
}
