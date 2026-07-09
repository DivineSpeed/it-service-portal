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
