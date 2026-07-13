/**
 * requestSortFields.js — queue list sort constants (mirrors backend REQUEST_SORT_FIELDS).
 */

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

/** "Older than N hours and still sitting in the queue" presets — reuse the
 * same aging thresholds already used to color queue rows (see
 * `admin/utils/requestQueueUtils.js`'s `getRequestAgeLevel`: 48h = warning,
 * 96h = critical), rather than an arbitrary recency window. */
export const DATE_PRESETS = Object.freeze({
  H24: '24h',
  H48: '48h',
  H96: '96h',
});

export const DATE_PRESET_HOURS = Object.freeze({
  [DATE_PRESETS.H24]: 24,
  [DATE_PRESETS.H48]: 48,
  [DATE_PRESETS.H96]: 96,
});
