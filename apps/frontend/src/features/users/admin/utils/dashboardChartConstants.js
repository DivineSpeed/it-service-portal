import { REQUEST_STATUS } from '../../../../constants/requests/requestStatus';
import { AVATAR_BG } from '../../../../utils/avatar';

// tokens.css's chart palette — order is the only thing that matters here.
export const BAR_COLORS = [
  'var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)', 'var(--color-chart-4)',
  'var(--color-chart-5)', 'var(--color-chart-6)', 'var(--color-chart-7)',
];

// Derived from AVATAR_BG (not a separately maintained copy) so this chart can
// never drift back out of sync with the avatar/role-badge colors elsewhere.
export const ROLE_COLORS = AVATAR_BG;

// Fixed lifecycle order (not sorted by count, unlike the department bar) —
// a request's status is a funnel, not an unordered category, so reading top
// to bottom as "further along" is more useful than reading by magnitude.
// Colors mirror RequestStatusBadge.css's own status semantics exactly, so a
// bar here always means the same thing it does everywhere else in the app.
export const STATUS_CHART_ORDER = [
  REQUEST_STATUS.SUBMITTED, REQUEST_STATUS.APPROVED, REQUEST_STATUS.IN_PROGRESS,
  REQUEST_STATUS.COMPLETED, REQUEST_STATUS.REJECTED,
];

export const STATUS_COLORS = {
  [REQUEST_STATUS.SUBMITTED]:   'var(--color-brand-navy)',
  [REQUEST_STATUS.APPROVED]:    'var(--color-success)',
  [REQUEST_STATUS.IN_PROGRESS]: 'var(--color-warning)',
  [REQUEST_STATUS.COMPLETED]:   'var(--color-success)',
  [REQUEST_STATUS.REJECTED]:    'var(--color-error)',
};

/** Recharts Pie `label` renderer — hides the label on slivers under ~4% so
 * they don't overlap each other around the donut. */
export function renderPieLabel({ percent }) {
  return percent > 0.04 ? `${(percent * 100).toFixed(0)}%` : '';
}
