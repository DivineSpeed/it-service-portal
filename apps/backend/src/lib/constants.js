/**
 * constants.js — shared backend constants (single source of truth).
 *
 * Import from here instead of inline string literals for cache keys,
 * audit actions, LDAP groups, and auth cookie naming.
 */

// ─── Cache keys ───────────────────────────────────────────────────────────────

export const CACHE_KEYS = Object.freeze({
  ADMIN_STATS:      'admin:stats',
  USER_DEPARTMENTS: 'users:departments',
});

// ─── Audit log ────────────────────────────────────────────────────────────────

export const AUDIT_ACTIONS = Object.freeze({
  LOGIN:             'LOGIN',
  LOGOUT:            'LOGOUT',
  ROLE_CHANGED:      'ROLE_CHANGED',
  USER_ACTIVATED:    'USER_ACTIVATED',
  USER_DEACTIVATED:  'USER_DEACTIVATED',
  USER_DELETED:      'USER_DELETED',
  USER_RESTORED:     'USER_RESTORED',
  FORCE_LOGOUT:      'FORCE_LOGOUT',
  MANAGER_ASSIGNED:  'MANAGER_ASSIGNED',
  MANAGER_REMOVED:   'MANAGER_REMOVED',
});

export const ENTITY_TYPES = Object.freeze({
  USER: 'User',
});

// ─── LDAP ─────────────────────────────────────────────────────────────────────

/** CN names in ou=Groups,dc=poulina,dc=local — must match seed.ldif */
export const LDAP_GROUPS = Object.freeze({
  IT_ADMINS: 'ITAdmins',
  MANAGERS:  'Managers',
  EMPLOYEES: 'Employees',
});

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const COOKIE_NAME = 'token';

/** Default JWT / cookie lifetime — keep in sync with JWT_EXPIRES_IN env */
export const JWT_DEFAULT_EXPIRES_IN = '8h';
export const JWT_COOKIE_MAX_AGE_MS  = 8 * 60 * 60 * 1000;

// ─── User list sorting ────────────────────────────────────────────────────────

export const USER_SORT_FIELDS = Object.freeze([
  'fullName',
  'department',
  'role',
  'isActive',
  'lastLoginAt',
  'createdAt',
]);

export const SORT_ORDERS = Object.freeze(['asc', 'desc']);
