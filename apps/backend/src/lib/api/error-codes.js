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
  HAS_ASSIGNED_REQUESTS: 'HAS_ASSIGNED_REQUESTS',
  HAS_PENDING_APPROVALS: 'HAS_PENDING_APPROVALS',

  // ── Request management (Sprint 2) ───────────────────────────────────────────
  REQUEST_NOT_FOUND:          'REQUEST_NOT_FOUND',
  REQUEST_TYPE_NOT_FOUND:     'REQUEST_TYPE_NOT_FOUND',
  REQUEST_CATEGORY_NOT_FOUND: 'REQUEST_CATEGORY_NOT_FOUND',
  REQUEST_CATEGORY_HAS_TYPES: 'REQUEST_CATEGORY_HAS_TYPES',
  REQUEST_CATEGORY_SLUG_TAKEN:'REQUEST_CATEGORY_SLUG_TAKEN',
  NO_MANAGER_ASSIGNED:        'NO_MANAGER_ASSIGNED',
  MANAGER_INACTIVE:           'MANAGER_INACTIVE',
  APPROVER_NOT_CONFIGURED:    'APPROVER_NOT_CONFIGURED',
  PDF_NOT_AVAILABLE:          'PDF_NOT_AVAILABLE',
  INVALID_STATUS_TRANSITION:  'INVALID_STATUS_TRANSITION',
  APPROVAL_REASON_REQUIRED:   'APPROVAL_REASON_REQUIRED',
  NOT_CURRENT_APPROVER:       'NOT_CURRENT_APPROVER',
  REQUEST_TYPE_HAS_REQUESTS: 'REQUEST_TYPE_HAS_REQUESTS',
  ROUTING_INFO_MISSING:       'ROUTING_INFO_MISSING',

  // ── Template assets (Phase 6F4) ─────────────────────────────────────────────
  FILE_TOO_LARGE:            'FILE_TOO_LARGE',
  INVALID_FILE_TYPE:         'INVALID_FILE_TYPE',
  TEMPLATE_ASSET_NOT_FOUND:  'TEMPLATE_ASSET_NOT_FOUND',

  // ── Signatures (Phase 6F5) ──────────────────────────────────────────────────
  SIGNATURE_REQUIRED:      'SIGNATURE_REQUIRED',
  INVALID_SIGNATURE_IMAGE: 'INVALID_SIGNATURE_IMAGE',
  SIGNATURE_NOT_FOUND:     'SIGNATURE_NOT_FOUND',
};
