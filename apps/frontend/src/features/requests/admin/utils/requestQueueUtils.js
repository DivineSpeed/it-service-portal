/** Column width sum — tuned for expanded sidebar at 1280px. */
export const QUEUE_SCROLL_X_ADMIN = 900;
export const QUEUE_SCROLL_X_DISPATCHER = 1020;

export function formatRequestAge(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(totalMinutes / (60 * 24));
  const h = Math.floor((totalMinutes - d * 60 * 24) / 60);
  const m = totalMinutes % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function getRequestAgeLevel(iso) {
  if (!iso) return null;
  const hours = (Date.now() - new Date(iso).getTime()) / 3600000;
  if (hours >= 96) return 'critical';
  if (hours >= 48) return 'warning';
  return null;
}

/** @deprecated Use getRequestAgeLevel for row styling */
export function getRequestAgeBadge(iso, t) {
  const level = getRequestAgeLevel(iso);
  if (level === 'critical') return { status: 'AGING_CRITICAL', label: t('queue.critical') };
  if (level === 'warning') return { status: 'AGING_WARNING', label: t('queue.warning') };
  return { status: null, label: null };
}

export function formatCategoryTitle(record) {
  const category = record.requestType?.category?.name;
  const title = record.title ?? '—';
  return category ? `${category} — ${title}` : title;
}

export function canBulkAssign(record) {
  return record.status !== 'DRAFT' && record.status !== 'COMPLETED';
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
