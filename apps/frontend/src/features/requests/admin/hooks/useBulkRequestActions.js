import { useCallback } from 'react';
import {
  assignRequest,
  startRequest,
  completeRequest,
} from '../../../../services/requestsService';
import {
  canBulkAssign,
  canBulkComplete,
  canBulkStart,
  filterEligible,
} from '../utils/requestQueueUtils';

export function useBulkRequestActions({
  selectedKeys,
  records,
  currentUserId,
  isDispatcher,
  msgApi,
  t,
  onClear,
  onSuccess,
}) {
  return useCallback(async (action, extra = {}) => {
    const ids = [...selectedKeys];
    if (!ids.length) return;

    let eligible = [];
    let ops = [];

    if (action === 'assign') {
      eligible = filterEligible(records, ids, canBulkAssign);
      if (!extra.assigneeUserId || !eligible.length) return;
      ops = eligible.map((r) => () => assignRequest(r.id, extra.assigneeUserId));
    } else if (action === 'start') {
      eligible = filterEligible(records, ids, (r) => canBulkStart(r, currentUserId));
      if (!eligible.length) return;
      ops = eligible.map((r) => () => startRequest(r.id));
    } else if (action === 'complete') {
      eligible = filterEligible(records, ids, (r) => canBulkComplete(r, currentUserId));
      if (!eligible.length) return;
      ops = eligible.map((r) => () => completeRequest(r.id));
    } else {
      return;
    }

    const results = await Promise.allSettled(ops.map((fn) => fn()));
    const failed = results.filter((r) => r.status === 'rejected').length;
    const succeeded = eligible.length - failed;

    if (failed > 0) {
      msgApi.warning(t('bulk.partialSuccess', { succeeded, failed }));
    } else {
      const key = action === 'assign'
        ? 'bulk.assignSuccess'
        : action === 'start'
          ? 'bulk.startSuccess'
          : 'bulk.completeSuccess';
      msgApi.success(t(key, { count: succeeded }));
    }

    onClear();
    await onSuccess?.();
  }, [
    selectedKeys, records, currentUserId, isDispatcher,
    msgApi, t, onClear, onSuccess,
  ]);
}

export function getBulkEligibleCounts(records, selectedKeys, currentUserId, isDispatcher) {
  const ids = [...selectedKeys];
  if (!ids.length) {
    return { assign: 0, start: 0, complete: 0 };
  }

  return {
    assign: isDispatcher
      ? filterEligible(records, ids, canBulkAssign).length
      : 0,
    start: !isDispatcher
      ? filterEligible(records, ids, (r) => canBulkStart(r, currentUserId)).length
      : 0,
    complete: !isDispatcher
      ? filterEligible(records, ids, (r) => canBulkComplete(r, currentUserId)).length
      : 0,
  };
}
