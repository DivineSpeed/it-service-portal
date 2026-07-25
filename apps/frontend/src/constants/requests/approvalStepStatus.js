/**
 * approvalStepStatus.js — approval step status constants (mirrors backend
 * APPROVAL_STEP_STATUS / the Prisma ApprovalStepStatus enum).
 */

export const APPROVAL_STEP_STATUS = Object.freeze({
  WAITING:  'WAITING',
  PENDING:  'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  SKIPPED:  'SKIPPED',
});
