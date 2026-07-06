import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../constants/queryKeys';

/**
 * Invalidates all user-related React Query caches (list, stats, manager pickers).
 */
export function useInvalidateUserCaches() {
  const queryClient = useQueryClient();

  return useCallback(() => Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.users.root }),
    queryClient.invalidateQueries({ queryKey: queryKeys.stats.admin }),
    queryClient.invalidateQueries({ queryKey: queryKeys.managers }),
  ]), [queryClient]);
}
