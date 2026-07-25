import { useCallback } from 'react';
import {
  assignRequest,
  startRequest,
  completeRequest,
} from '../../../../../services/requests/requestsService';
import { useBulkActionRunner } from '../../../../../hooks/useBulkActionRunner';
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
  msgApi,
  t,
  onClear,
  onSuccess,
}) {
  const runBulk = useBulkActionRunner({ msgApi, t, onClear, onDone: onSuccess });

  return useCallback(async (action, extra = {}) => {
    const ids = [...selectedKeys];
    if (!ids.length) return;

    let eligible = [];
    let ops = [];
    let successKey;

    if (action === 'assign') {
      eligible = filterEligible(records, ids, canBulkAssign);
      if (!extra.assigneeUserId || !eligible.length) return;
      ops = eligible.map((r) => () => assignRequest(r.id, extra.assigneeUserId));
      successKey = 'bulk.assignSuccess';
    } else if (action === 'start') {
      eligible = filterEligible(records, ids, (r) => canBulkStart(r, currentUserId));
      if (!eligible.length) return;
      ops = eligible.map((r) => () => startRequest(r.id));
      successKey = 'bulk.startSuccess';
    } else if (action === 'complete') {
      eligible = filterEligible(records, ids, (r) => canBulkComplete(r, currentUserId));
      if (!eligible.length) return;
      ops = eligible.map((r) => () => completeRequest(r.id));
      successKey = 'bulk.completeSuccess';
    } else {
      return;
    }

    await runBulk(ops, { successKey });
  }, [selectedKeys, records, currentUserId, runBulk]);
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
