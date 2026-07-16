import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ROLES } from '../constants/roles';

/** Shared role select options for dropdowns and pickers. */
export function useRoleOptions() {
  const { t } = useTranslation('users');

  return useMemo(() => [
    { value: ROLES.EMPLOYEE,         label: t('roles.EMPLOYEE') },
    { value: ROLES.MANAGER,          label: t('roles.MANAGER') },
    { value: ROLES.IT_ADMINISTRATOR, label: t('roles.IT_ADMINISTRATOR') },
  ], [t]);
}
