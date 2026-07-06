import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getApiErrorCode } from '../utils/errors';

export function useApiAction(msgApi) {
  const { t } = useTranslation('common');

  return useCallback(
    async (apiFn, { successMsg, onSuccess } = {}) => {
      try {
        const result = await apiFn();
        if (successMsg) msgApi.success(successMsg);
        if (onSuccess)  onSuccess(result);
        return result;
      } catch (err) {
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
