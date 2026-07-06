/**
 * queryKeys.js — React Query cache key factories.
 *
 * Use these everywhere so invalidation stays consistent:
 *   queryClient.invalidateQueries({ queryKey: queryKeys.users.root })
 */

export const queryKeys = {
  users: {
    root:  ['users'],
    audit: (userId) => ['users', userId, 'audit'],
  },
  managers: ['users', 'managers'],
  stats: {
    admin: ['admin', 'stats'],
  },
};
