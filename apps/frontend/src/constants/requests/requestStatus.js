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

/** REQUEST_STATUSES minus EXPIRED — a leftover from the never-built
 * access-lifecycle feature; no Request row can ever actually reach it, so
 * no status filter/dropdown should ever offer it as an option. Every
 * narrower status list below derives from REQUEST_STATUSES by removing
 * entries, never the other way around — REQUEST_STATUSES is the one
 * source of truth (mirrors the backend RequestStatus enum). */
export const FILTERABLE_REQUEST_STATUSES = Object.freeze(
  REQUEST_STATUSES.filter((s) => s !== REQUEST_STATUS.EXPIRED),
);

/** FILTERABLE_REQUEST_STATUSES minus DRAFT — statuses meaningful to filter/
 * search on once a request has left the requester's hands. DRAFT is only
 * ever visible to the requester themselves, so it can never appear in a
 * queue/approvals/history list. */
export const NON_DRAFT_REQUEST_STATUSES = Object.freeze(
  FILTERABLE_REQUEST_STATUSES.filter((s) => s !== REQUEST_STATUS.DRAFT),
);
