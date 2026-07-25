/**
 * Mirrors apps/backend/src/lib/constants.js's VARIABLE_TYPES / FIELD_OWNERS —
 * the vocabulary for a request-type template's Variable nodes.
 */

export const VARIABLE_TYPES = Object.freeze({
  TEXT:      'text',
  NUMBER:    'number',
  DATE:      'date',
  CHECKBOX:  'checkbox',
  DROPDOWN:  'dropdown',
  MULTILINE: 'multiline',
  SIGNATURE: 'signature',
});

export const FIELD_OWNERS = Object.freeze({
  REQUESTER:         'REQUESTER',
  LINE_MANAGER:      'LINE_MANAGER',
  GENERAL_DIRECTOR:  'GENERAL_DIRECTOR',
  INFO_RESP_DICK:    'INFO_RESP_DICK',
  INFO_RESP_PGH:     'INFO_RESP_PGH',
});
