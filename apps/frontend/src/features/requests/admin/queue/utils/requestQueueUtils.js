import {
  REQUEST_AGING_WARNING_HOURS, REQUEST_AGING_CRITICAL_HOURS, REQUEST_AGING_LEVEL,
} from '../../../../../constants/requests/requestAging';
import { APPROVAL_STEP_STATUS } from '../../../../../constants/requests/approvalStepStatus';

/** Column width sum — tuned for expanded sidebar at 1280px. */
export const QUEUE_SCROLL_X_ADMIN = 900;
export const QUEUE_SCROLL_X_DISPATCHER = 1020;

export function getRequestAgeLevel(iso) {
  if (!iso) return null;
  const hours = (Date.now() - new Date(iso).getTime()) / 3600000;
  if (hours >= REQUEST_AGING_CRITICAL_HOURS) return REQUEST_AGING_LEVEL.CRITICAL;
  if (hours >= REQUEST_AGING_WARNING_HOURS) return REQUEST_AGING_LEVEL.WARNING;
  return null;
}

/** When did it become the current approver's turn on this request? The
 * previous step's decidedAt, or submittedAt if it's the first step —
 * *not* the request's overall submittedAt, which would over-age a request
 * that simply sat with an earlier approver for a while. Powers the Pending
 * Approvals inbox's aging tint (reuses getRequestAgeLevel's thresholds). */
export function getApprovalTurnAt(record) {
  const steps = record.approvalSteps ?? [];
  const pendingStep = steps.find((s) => s.status === APPROVAL_STEP_STATUS.PENDING);
  if (!pendingStep || pendingStep.order <= 1) return record.submittedAt ?? null;
  const prevStep = steps.find((s) => s.order === pendingStep.order - 1);
  return prevStep?.decidedAt ?? record.submittedAt ?? null;
}

/** @deprecated Use getRequestAgeLevel for row styling */
export function getRequestAgeBadge(iso, t) {
  const level = getRequestAgeLevel(iso);
  if (level === REQUEST_AGING_LEVEL.CRITICAL) return { status: 'AGING_CRITICAL', label: t('queue.critical') };
  if (level === REQUEST_AGING_LEVEL.WARNING) return { status: 'AGING_WARNING', label: t('queue.warning') };
  return { status: null, label: null };
}

export function formatCategoryTitle(record) {
  const category = record.requestType?.category?.name;
  const title = record.title ?? '—';
  return category ? `${category} — ${title}` : title;
}

export function canBulkAssign(record) {
  return record.status !== 'DRAFT' && record.status !== 'COMPLETED' && record.status !== 'REJECTED';
}

export function canBulkStart(record, userId) {
  return record.status === 'APPROVED' && record.assignee?.id === userId;
}

export function canBulkComplete(record, userId) {
  return record.status === 'IN_PROGRESS' && record.assignee?.id === userId;
}

export function filterEligible(records, selectedIds, predicate) {
  const idSet = new Set(selectedIds);
  return records.filter((r) => idSet.has(r.id) && predicate(r));
}
