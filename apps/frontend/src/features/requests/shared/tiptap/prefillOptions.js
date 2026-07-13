/**
 * prefillOptions.js — shared prefill vocabulary for a Variable node's
 * `prefill` attr. Used both by `DynamicRequestForm` (resolving/previewing a
 * prefill at fill time) and the admin `VariableConfigModal` (picking a
 * prefill source when authoring the field).
 */

/** prefill key -> user object key to read at fill time (client-side). */
export const USER_PREFILL_MAP = {
  fullName:   'fullName',
  department: 'department',
  service:    'department',
  jobTitle:   'jobTitle',
  email:      'email',
  subsidiary: 'subsidiary',
  site:       'site',
};

/** prefill keys computed server-side at submit time — never client-editable,
 * just previewed client-side (see `computedPreviewValue`). */
export const COMPUTED_PREFILLS = new Set(['submissionDate']);

export function computedPreviewValue(prefill) {
  if (prefill === 'submissionDate') return new Date().toISOString().slice(0, 10);
  return null;
}

/** Every valid `prefill` value, for the admin's variable-config picker. */
export const PREFILL_OPTIONS = [
  ...new Set([...Object.keys(USER_PREFILL_MAP), ...COMPUTED_PREFILLS]),
];

/** Which variable type(s) each prefill key makes sense for — a date prefill
 * offered on a checkbox field, or a name prefill on a date field, would just
 * be nonsensical. Used to filter the admin's prefill picker by the field's
 * currently-selected type. */
const PREFILL_COMPATIBLE_TYPES = {
  fullName:       ['text'],
  department:     ['text'],
  service:        ['text'],
  jobTitle:       ['text'],
  email:          ['text'],
  subsidiary:     ['text'],
  site:           ['text'],
  submissionDate: ['date'],
};

/** @returns {string[]} the subset of PREFILL_OPTIONS valid for `type` */
export function prefillOptionsForType(type) {
  return PREFILL_OPTIONS.filter((p) => PREFILL_COMPATIBLE_TYPES[p]?.includes(type));
}
