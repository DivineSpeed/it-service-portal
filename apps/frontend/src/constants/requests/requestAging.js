/**
 * requestAging.js — shared "how stale is this" thresholds (mirrors backend
 * stats.service.js's AGING_WARNING_HOURS/AGING_CRITICAL_HOURS). One source
 * for both requestQueueUtils.js's getRequestAgeLevel (row tinting on the
 * admin queue and the Pending Approvals inbox) and requestSortFields.js's
 * DATE_PRESET_RANGES (queue filter buckets), so the two can't drift apart.
 */

export const REQUEST_AGING_WARNING_HOURS  = 48;
export const REQUEST_AGING_CRITICAL_HOURS = 96;

export const REQUEST_AGING_LEVEL = Object.freeze({
  WARNING:  'warning',
  CRITICAL: 'critical',
});
