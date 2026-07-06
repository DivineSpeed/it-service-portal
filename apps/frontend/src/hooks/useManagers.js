import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getUsers } from '../services/usersService';
import { ROLES } from '../constants/roles';
import { queryKeys } from '../constants/queryKeys';

const MANAGER_LIST_LIMIT = 100;

/**
 * Fetches managers for assignment pickers (React Query cached).
 * @param {{ enabled?: boolean, msgApi?: object }} options
 */
export function useManagers({ enabled = true, msgApi } = {}) {
  const { t } = useTranslation('users');

  const { data: managers = [], isLoading, error } = useQuery({
    queryKey: queryKeys.managers,
    queryFn:  () => getUsers({ role: ROLES.MANAGER, limit: MANAGER_LIST_LIMIT, page: 1 }),
    enabled,
    select:   (res) => res.data,
  });

  useEffect(() => {
    if (error) msgApi?.error(t('error.loadFailed'));
  }, [error, msgApi, t]);

  const options = useMemo(
    () => managers.map((m) => ({ value: m.id, label: m.fullName })),
    [managers],
  );

  return { managers, options, loading: isLoading };
}
