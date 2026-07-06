import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ROLES } from '../constants/roles';

/**
 * Shared role select options for dropdowns and pickers.
 * @param {{ excludeRole?: string }} options — omit a role value (e.g. user's current role)
 */
export function useRoleOptions({ excludeRole } = {}) {
  const { t } = useTranslation('users');

  return useMemo(() => [
    { value: ROLES.EMPLOYEE,         label: t('roles.EMPLOYEE') },
    { value: ROLES.MANAGER,          label: t('roles.MANAGER') },
    { value: ROLES.IT_ADMINISTRATOR, label: t('roles.IT_ADMINISTRATOR') },
  ].filter((opt) => opt.value !== excludeRole), [t, excludeRole]);
}
