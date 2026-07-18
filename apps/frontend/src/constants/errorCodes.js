/**
 * errorCodes.js — mirrors the backend ERROR_CODES constants.
 *
 * The frontend uses these to look up translated error messages in
 * common:errors.<code> before falling back to the raw server message.
 *
 * Keep in sync with apps/backend/src/lib/error-codes.js.
 */

export const ERROR_CODES = {
  // ── Auth ────────────────────────────────────────────────────────────────────
  INVALID_CREDENTIALS:         'INVALID_CREDENTIALS',
  ACCOUNT_INACTIVE:            'ACCOUNT_INACTIVE',
  ACCOUNT_DELETED:             'ACCOUNT_DELETED',
  SESSION_EXPIRED:             'SESSION_EXPIRED',

  // ── Self-operation guards ───────────────────────────────────────────────────
  SELF_DEACTIVATION_FORBIDDEN: 'SELF_DEACTIVATION_FORBIDDEN',
  SELF_DELETION_FORBIDDEN:     'SELF_DELETION_FORBIDDEN',
  SELF_LOGOUT_FORBIDDEN:       'SELF_LOGOUT_FORBIDDEN',

  // ── User management ────────────────────────────────────────────────────────
  USER_NOT_FOUND:              'USER_NOT_FOUND',
  USER_ALREADY_DELETED:        'USER_ALREADY_DELETED',
  USER_NOT_DELETED:            'USER_NOT_DELETED',
  MANAGER_NOT_FOUND:           'MANAGER_NOT_FOUND',
  HAS_ASSIGNED_REQUESTS:       'HAS_ASSIGNED_REQUESTS',
  HAS_PENDING_APPROVALS:       'HAS_PENDING_APPROVALS',
};
