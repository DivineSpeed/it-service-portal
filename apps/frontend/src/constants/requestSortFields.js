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

export const DATE_PRESETS = Object.freeze({
  H12: '12h',
  H24: '24h',
  H48: '48h',
});

export const DATE_PRESET_HOURS = Object.freeze({
  [DATE_PRESETS.H12]: 12,
  [DATE_PRESETS.H24]: 24,
  [DATE_PRESETS.H48]: 48,
});
