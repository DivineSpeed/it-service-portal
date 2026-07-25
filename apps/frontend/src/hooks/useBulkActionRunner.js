import { useCallback } from 'react';

/**
 * Shared bulk-mutation runner: fires every op in parallel via
 * `Promise.allSettled`, reports partial-success/full-success via `msgApi`
 * (`bulk.partialSuccess` / a caller-provided success key), clears the
 * selection, then runs a post-action side effect (cache invalidation,
 * refetch). Used by every bulk action bar (users, requests queue) instead of
 * each reimplementing the same allSettled/count/toast/clear sequence.
 *
 * @param {{ msgApi: object, t: Function, onClear: Function, onDone?: Function }} deps
 * @returns {(ops: Array<() => Promise<unknown>>, opts: { successKey: string, successParams?: object }) => Promise<void>}
 */
export function useBulkActionRunner({ msgApi, t, onClear, onDone }) {
  return useCallback(async (ops, { successKey, successParams = {} } = {}) => {
    if (!ops.length) return;

    const results = await Promise.allSettled(ops.map((fn) => fn()));
    const failed = results.filter((r) => r.status === 'rejected').length;
    const succeeded = ops.length - failed;

    if (failed > 0) {
      msgApi.warning(t('bulk.partialSuccess', { succeeded, failed }));
    } else {
      msgApi.success(t(successKey, { count: succeeded, ...successParams }));
    }

    onClear();
    await onDone?.();
  }, [msgApi, t, onClear, onDone]);
}
