/**
 * errors.js — helpers for reading API error responses.
 */

import { ERROR_CODES } from '../constants/errorCodes.js';

/**
 * Extract the machine-readable error code from an Axios error, if present.
 * @param {unknown} err
 * @returns {string|null}
 */
export function getApiErrorCode(err) {
  return err?.response?.data?.error?.code ?? null;
}

/**
 * Check whether an Axios error matches a known ERROR_CODES value.
 * @param {unknown} err
 * @param {string}  code — use ERROR_CODES.* constants
 */
export function isApiErrorCode(err, code) {
  return getApiErrorCode(err) === code;
}

/**
 * Extract the structured `fields` payload from an Axios error, if present
 * (e.g. `{ assignedRequestsCount }` on a HAS_ASSIGNED_REQUESTS response).
 * @param {unknown} err
 * @returns {object|null}
 */
export function getApiErrorFields(err) {
  return err?.response?.data?.error?.fields ?? null;
}

export { ERROR_CODES };
