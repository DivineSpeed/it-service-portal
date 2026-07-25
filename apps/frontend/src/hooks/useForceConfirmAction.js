import { useCallback } from 'react';
import { Modal } from 'antd';
import { ERROR_CODES } from '../constants/errorCodes';
import { getApiErrorCode, getApiErrorFields } from '../utils/errors';

/**
 * Runs an API action that can fail with HAS_ASSIGNED_REQUESTS (the target
 * user's active duties would otherwise be silently dropped) — offers a
 * Modal.confirm to retry the same call with force:true. Shared by
 * RoleChangeModal (role downgrade) and the Users table's delete action;
 * both had hand-rolled, near-identical copies of this before.
 *
 * @param {Function} run — an useApiAction(msgApi) instance.
 */
export function useForceConfirmAction(run) {
  return useCallback((makeApiCall, {
    successMsg, onSuccess,
    confirmTitle, confirmContent, confirmOkText, confirmCancelText, danger = false,
  } = {}) => {
    function attempt(force) {
      return run(
        () => makeApiCall(force),
        {
          successMsg,
          onSuccess,
          onError: (err) => {
            if (getApiErrorCode(err) !== ERROR_CODES.HAS_ASSIGNED_REQUESTS) return false;
            const { assignedRequestsCount } = getApiErrorFields(err) ?? {};
            Modal.confirm({
              title:   confirmTitle,
              content: confirmContent(assignedRequestsCount),
              okText:      confirmOkText,
              cancelText:  confirmCancelText,
              okButtonProps: danger ? { danger: true } : undefined,
              onOk: () => attempt(true),
            });
            return true;
          },
        },
      );
    }
    return attempt(false);
  }, [run]);
}
