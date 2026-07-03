/**
 * Error Codes — machine-readable identifiers for all known business errors.
 *
 * Rules:
 *   - Use SCREAMING_SNAKE_CASE, grouped by domain.
 *   - These codes are sent in API error responses alongside the English message.
 *   - The frontend maps each code → a localised i18n key (common:errors.<code>).
 *   - Never reuse a code for a different meaning.
 *   - When adding a new error, add the code here AND the i18n key to
 *     both en/common.json and fr/common.json.
 */

export const ERROR_CODES = {
  // ── Auth ────────────────────────────────────────────────────────────────────
  INVALID_CREDENTIALS:      'INVALID_CREDENTIALS',
  ACCOUNT_INACTIVE:         'ACCOUNT_INACTIVE',
  ACCOUNT_DELETED:          'ACCOUNT_DELETED',
  SESSION_EXPIRED:          'SESSION_EXPIRED',

  // ── Self-operation guards ───────────────────────────────────────────────────
  SELF_DEACTIVATION_FORBIDDEN: 'SELF_DEACTIVATION_FORBIDDEN',
  SELF_DELETION_FORBIDDEN:     'SELF_DELETION_FORBIDDEN',
  SELF_LOGOUT_FORBIDDEN:       'SELF_LOGOUT_FORBIDDEN',

  // ── User management ────────────────────────────────────────────────────────
  USER_NOT_FOUND:        'USER_NOT_FOUND',
  USER_ALREADY_DELETED:  'USER_ALREADY_DELETED',
  USER_NOT_DELETED:      'USER_NOT_DELETED',
  MANAGER_NOT_FOUND:     'MANAGER_NOT_FOUND',
  INVALID_MANAGER_ROLE:  'INVALID_MANAGER_ROLE',
};
