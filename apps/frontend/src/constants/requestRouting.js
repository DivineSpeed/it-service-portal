export const DISPATCHER_TITLE = 'IT Dispatcher';

/**
 * Mirrors backend's isExemptFromLineManager (lib/approval-chain.js) — the
 * only two titles that legitimately have no line manager by design, so the
 * "no manager" UI gate must not block them from submitting requests.
 */
export const LINE_MANAGER_EXEMPT_TITLES = Object.freeze([
  'General Director',
  'Head of IT - PGH',
]);

export function isExemptFromLineManager(jobTitle) {
  return LINE_MANAGER_EXEMPT_TITLES.includes(jobTitle);
}
