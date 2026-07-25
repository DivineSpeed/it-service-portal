import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getUsers } from '../services/usersService';
import { queryKeys } from '../constants/queryKeys';
import { ROLES, isAdminManager } from '../constants/roles';

const IT_ADMIN_LIST_LIMIT = 100;

/**
 * Fetches the assignable IT admin pool for dispatcher pickers (queue assign,
 * assignment rules) — single-role IT_ADMINISTRATOR only, since a dual-role
 * AdminManager (Head of IT) routes/assigns work but never personally
 * fulfills it (mirrors the backend's requireItAdminAssignee /
 * requireAssigneeUser gate).
 * @param {{ enabled?: boolean }} [options]
 */
export function useAssignableItAdmins({ enabled = true } = {}) {
  const { data: adminUsers = [], isLoading } = useQuery({
    queryKey: queryKeys.users.itAdmins,
    queryFn: async () => {
      const result = await getUsers({ role: ROLES.IT_ADMINISTRATOR, limit: IT_ADMIN_LIST_LIMIT });
      return result.data.filter((u) => !isAdminManager(u.role));
    },
    enabled,
    staleTime: 60_000,
  });

  const adminOptions = useMemo(
    () => adminUsers.map((u) => ({
      value: u.id,
      label: `${u.fullName} (${u.jobTitle || u.email})`,
    })),
    [adminUsers],
  );

  return { adminUsers, adminOptions, loading: isLoading };
}
