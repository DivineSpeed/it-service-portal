/**
 * constants.js — shared backend constants (single source of truth).
 *
 * Import from here instead of inline string literals for cache keys,
 * audit actions, LDAP groups, and auth cookie naming.
 */

// ─── Cache keys ───────────────────────────────────────────────────────────────

export const CACHE_KEYS = Object.freeze({
  ADMIN_STATS:       'admin:stats',
  USER_DEPARTMENTS:  'users:departments',
  USER_SUBSIDIARIES: 'users:subsidiaries',
  USER_SITES:        'users:sites',
  USER_SUBSIDIARY_SITES: 'users:subsidiary-sites',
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
  PROFILE_UPDATED:   'PROFILE_UPDATED',
  // Sprint 2 — requests
  REQUEST_CREATED:   'REQUEST_CREATED',
  REQUEST_SUBMITTED: 'REQUEST_SUBMITTED',
  REQUEST_APPROVED:  'REQUEST_APPROVED',
  REQUEST_REJECTED:  'REQUEST_REJECTED',
  REQUEST_ASSIGNED:  'REQUEST_ASSIGNED',
  REQUEST_STARTED:   'REQUEST_STARTED',
  REQUEST_COMPLETED:      'REQUEST_COMPLETED',
  REQUEST_TYPE_CREATED: 'REQUEST_TYPE_CREATED',
  REQUEST_TYPE_UPDATED: 'REQUEST_TYPE_UPDATED',
  REQUEST_TYPE_DELETED: 'REQUEST_TYPE_DELETED',
  REQUEST_CATEGORY_CREATED: 'REQUEST_CATEGORY_CREATED',
  REQUEST_CATEGORY_UPDATED: 'REQUEST_CATEGORY_UPDATED',
  REQUEST_CATEGORY_DELETED: 'REQUEST_CATEGORY_DELETED',
  ROOT_TEMPLATE_UPDATED: 'ROOT_TEMPLATE_UPDATED',
});

export const ENTITY_TYPES = Object.freeze({
  USER:             'User',
  REQUEST:          'Request',
  REQUEST_TYPE:     'RequestType',
  REQUEST_CATEGORY: 'RequestCategory',
  ROOT_TEMPLATE:    'RootTemplate',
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

/** GET /requests — allowed sort fields */
export const REQUEST_SORT_FIELDS = Object.freeze([
  'submittedAt',
  'status',
  'title',
  'createdAt',
]);

/** GET /requests/approval-history — allowed sort fields. `decidedAt` isn't a
 * column on Request (it lives on the caller's own ApprovalStep row), so it
 * needs a distinct query path — see RequestModel.findDecidedForApprover. */
export const APPROVAL_HISTORY_SORT_FIELDS = Object.freeze([
  'submittedAt',
  'decidedAt',
]);

// ─── Request approval (Sprint 2) ──────────────────────────────────────────────

/** Canonical AD jobTitle values — must match Active Directory exactly */
export const APPROVAL_TITLES = Object.freeze({
  GENERAL_DIRECTOR: 'General Director',
  INFO_RESP_DICK:   'Head of IT - Dick',
  INFO_RESP_PGH:    'Head of IT - PGH',
});

export const APPROVAL_CHAIN_PRESETS = Object.freeze({
  NONE:             'NONE',
  STANDARD:         'STANDARD',
  EXTENDED:         'EXTENDED',
  STANDARD_WITH_IT: 'STANDARD_WITH_IT',
  EXECUTIVE_ONLY:   'EXECUTIVE_ONLY',
});

export const APPROVAL_STEP_TYPES = Object.freeze({
  LINE_MANAGER:     'LINE_MANAGER',
  GENERAL_DIRECTOR: 'GENERAL_DIRECTOR',
  INFO_RESP_DICK:   'INFO_RESP_DICK',
  INFO_RESP_PGH:    'INFO_RESP_PGH',
});

/**
 * Who can fill a template Variable node — the requester, or any approval
 * step type. Resolved per-request in `resolveFieldOwners()` (approval-chain.js).
 */
export const FIELD_OWNERS = Object.freeze({
  REQUESTER: 'REQUESTER',
  ...APPROVAL_STEP_TYPES,
});

/** Typed Variable node kinds usable inside a request-type TipTap template. */
export const VARIABLE_TYPES = Object.freeze({
  TEXT:      'text',
  NUMBER:    'number',
  DATE:      'date',
  CHECKBOX:  'checkbox',
  DROPDOWN:  'dropdown',
  MULTILINE: 'multiline',
  SIGNATURE: 'signature',
});

/** Mirrors the Prisma RequestStatus enum in schema.prisma. */
export const REQUEST_STATUS = Object.freeze({
  DRAFT:       'DRAFT',
  SUBMITTED:   'SUBMITTED',
  APPROVED:    'APPROVED',
  REJECTED:    'REJECTED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED:   'COMPLETED',
  EXPIRED:     'EXPIRED',
});

export const REQUEST_STATUSES = Object.freeze(Object.values(REQUEST_STATUS));

/** Mirrors the Prisma ApprovalStepStatus enum in schema.prisma. */
export const APPROVAL_STEP_STATUS = Object.freeze({
  WAITING:  'WAITING',
  PENDING:  'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  SKIPPED:  'SKIPPED',
});

/** Mirrors the Prisma RequestProgressEventType enum in schema.prisma. */
export const REQUEST_PROGRESS_EVENT_TYPE = Object.freeze({
  STARTED:   'STARTED',
  COMPLETED: 'COMPLETED',
  RESET:     'RESET',
});

/** Mirrors the Prisma RequestProgressEventOutcome enum — only ever set on a
 * COMPLETED event. */
export const REQUEST_PROGRESS_EVENT_OUTCOME = Object.freeze({
  SUCCESS: 'SUCCESS',
  FAILED:  'FAILED',
});

/** Mirrors the Prisma AssignmentEventReason enum in schema.prisma. */
export const ASSIGNMENT_EVENT_REASON = Object.freeze({
  ROLE_CHANGE:  'ROLE_CHANGE',
  USER_DELETED: 'USER_DELETED',
});
