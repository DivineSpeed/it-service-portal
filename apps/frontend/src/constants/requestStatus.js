/**
 * requestStatus.js — request status constants (mirrors backend REQUEST_STATUS).
 */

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

/** Statuses meaningful to filter/search on once a request has left the
 * requester's hands — excludes DRAFT (only the requester can ever see one,
 * so it can never appear in a queue/approvals/history list) and EXPIRED
 * (unused today). */
export const NON_DRAFT_REQUEST_STATUSES = Object.freeze([
  REQUEST_STATUS.SUBMITTED,
  REQUEST_STATUS.APPROVED,
  REQUEST_STATUS.IN_PROGRESS,
  REQUEST_STATUS.COMPLETED,
  REQUEST_STATUS.REJECTED,
]);
