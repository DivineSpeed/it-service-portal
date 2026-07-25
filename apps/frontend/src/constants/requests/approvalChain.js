/**
 * Ordered step types per approval-chain preset — mirrors
 * apps/backend/src/lib/approval-chain.js's CHAIN_STEP_SEQUENCES.
 *
 * Used only to preview the approval trailer's expected sign-off rows before
 * a request is submitted (i.e. before real ApprovalStep records exist).
 */
export const CHAIN_STEP_SEQUENCES = Object.freeze({
  NONE:     [],
  STANDARD: ['LINE_MANAGER', 'GENERAL_DIRECTOR'],
  EXTENDED: ['LINE_MANAGER', 'GENERAL_DIRECTOR', 'INFO_RESP_DICK', 'INFO_RESP_PGH'],
  STANDARD_WITH_IT: ['LINE_MANAGER', 'GENERAL_DIRECTOR', 'INFO_RESP_DICK'],
  EXECUTIVE_ONLY:   ['GENERAL_DIRECTOR'],
});
