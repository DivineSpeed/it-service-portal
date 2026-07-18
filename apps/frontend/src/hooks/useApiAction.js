import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getApiErrorCode } from '../utils/errors';

export function useApiAction(msgApi) {
  const { t } = useTranslation('common');

  return useCallback(
    async (apiFn, { successMsg, onSuccess, onError } = {}) => {
      try {
        const result = await apiFn();
        if (successMsg) msgApi.success(successMsg);
        if (onSuccess)  onSuccess(result);
        return result;
      } catch (err) {
        // A caller that needs richer handling for a specific error (e.g. a
        // confirm-and-retry dialog) can return `true` from onError to signal
        // "already handled" and skip the generic toast below.
        if (onError && onError(err) === true) return;
        const code      = getApiErrorCode(err);
        const serverMsg = err?.response?.data?.error?.message;
        // Prefer a localised message for known codes; fall back to server msg → generic
        const localised = code ? t(`errors.${code}`, { defaultValue: '' }) : '';
        msgApi.error(localised || serverMsg || t('errors.generic'));
      }
    },
    [msgApi, t],
  );
}
