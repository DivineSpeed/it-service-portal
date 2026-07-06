import { useCallback } from 'react';
import {
  updateUserStatus, forceLogoutUser, deleteUser,
  updateUserRole, reassignManager,
} from '../../../../services/usersService';
import { BULK_ACTION } from '../../../../constants/bulkActions';
import { excludeSelf } from '../../../../utils/selection';
import { useInvalidateUserCaches } from '../../../../hooks/useInvalidateUserCaches';

/**
 * Orchestrates bulk user mutations with partial-success handling.
 * Invalidates users list + dashboard stats caches on completion.
 */
export function useBulkUserActions({
  selectedKeys, currentUserId, msgApi, t, onClear,
}) {
  const invalidateUserCaches = useInvalidateUserCaches();

  return useCallback(async (action, extra = {}) => {
    let ids = excludeSelf(selectedKeys, currentUserId);
    if (!ids.length) return;

    if (action === BULK_ACTION.MANAGER) {
      ids = ids.filter((id) => id !== extra.managerId);
      if (!ids.length) return;
    }

    const makeOps = () => {
      switch (action) {
        case BULK_ACTION.ACTIVATE:   return ids.map((id) => updateUserStatus(id, true));
        case BULK_ACTION.DEACTIVATE: return ids.map((id) => updateUserStatus(id, false));
        case BULK_ACTION.LOGOUT:     return ids.map((id) => forceLogoutUser(id));
        case BULK_ACTION.DELETE:     return ids.map((id) => deleteUser(id));
        case BULK_ACTION.ROLE:       return ids.map((id) => updateUserRole(id, extra.role));
        case BULK_ACTION.MANAGER:    return ids.map((id) => reassignManager(id, extra.managerId));
        default: return [];
      }
    };

    const results   = await Promise.allSettled(makeOps());
    const failed    = results.filter((r) => r.status === 'rejected').length;
    const succeeded = ids.length - failed;

    if (failed > 0) {
      msgApi.warning(t('bulk.partialSuccess', { succeeded, failed }));
    } else {
      const msgKey = action === BULK_ACTION.MANAGER ? 'bulk.managerSuccess' : 'bulk.success';
      msgApi.success(t(msgKey, { count: succeeded }));
    }

    onClear();
    await invalidateUserCaches();
  }, [selectedKeys, currentUserId, msgApi, t, onClear, invalidateUserCaches]);
}
