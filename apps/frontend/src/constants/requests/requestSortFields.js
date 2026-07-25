/**
 * requestSortFields.js — queue list sort constants (mirrors backend REQUEST_SORT_FIELDS).
 */

import { REQUEST_AGING_WARNING_HOURS, REQUEST_AGING_CRITICAL_HOURS } from './requestAging';

export const REQUEST_SORT_BY = Object.freeze({
  SUBMITTED_AT: 'submittedAt',
  STATUS:       'status',
  TITLE:        'title',
  CREATED_AT:   'createdAt',
});

export const SORT_ORDER = Object.freeze({
  ASC:  'asc',
  DESC: 'desc',
});

export const DEFAULT_REQUEST_SORT = Object.freeze({
  sortBy:    REQUEST_SORT_BY.SUBMITTED_AT,
  sortOrder: SORT_ORDER.DESC,
});

/** Mirrors backend APPROVAL_HISTORY_SORT_FIELDS (GET /requests/approval-history) —
 * `decidedAt` isn't a general request field, only meaningful for this
 * approver's own decided step, so it's a separate small set from
 * REQUEST_SORT_BY rather than folded into it. */
export const APPROVAL_HISTORY_SORT_BY = Object.freeze({
  SUBMITTED_AT: 'submittedAt',
  DECIDED_AT:   'decidedAt',
});

export const DEFAULT_APPROVAL_HISTORY_SORT = Object.freeze({
  sortBy:    APPROVAL_HISTORY_SORT_BY.DECIDED_AT,
  sortOrder: SORT_ORDER.DESC,
});

/** Mutually-exclusive "age bracket" presets — reuse the same aging
 * thresholds already used to color queue rows (`./requestAging.js`, consumed
 * by `admin/utils/requestQueueUtils.js`'s `getRequestAgeLevel`). Each
 * bracket is a disjoint `[fromHours, toHours)` window (older bound,
 * more-recent bound) so the three buttons partition the queue instead of
 * overlapping as nested "older than Nh" supersets; `fromHours: null` means
 * no lower bound (open-ended — "96h and beyond"). */
export const DATE_PRESETS = Object.freeze({
  H24: '24h',
  H48: '48h',
  H96: '96h',
});

export const DATE_PRESET_RANGES = Object.freeze({
  [DATE_PRESETS.H24]: { fromHours: REQUEST_AGING_WARNING_HOURS, toHours: 24 },
  [DATE_PRESETS.H48]: { fromHours: REQUEST_AGING_CRITICAL_HOURS, toHours: REQUEST_AGING_WARNING_HOURS },
  [DATE_PRESETS.H96]: { fromHours: null, toHours: REQUEST_AGING_CRITICAL_HOURS },
});
