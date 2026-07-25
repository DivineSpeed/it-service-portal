/**
 * HTTP error factory.
 *
 * Usage:
 *   throw createError(401, 'Invalid credentials', ERROR_CODES.INVALID_CREDENTIALS);
 *   throw createError(404, 'User not found',       ERROR_CODES.USER_NOT_FOUND);
 *
 * The `code` is a machine-readable constant (see lib/api/error-codes.js) that the
 * frontend maps to a localised message. The `message` is the English fallback
 * used in server logs and for clients that don't support codes yet.
 *
 * @param {number} status   - HTTP status code
 * @param {string} message  - English error description (for logs / fallback)
 * @param {string} [code]   - Machine-readable code from ERROR_CODES
 */
export function createError(status, message, code) {
  const err = new Error(message);
  err.status = status;
  if (code) err.code = code;
  return err;
}
