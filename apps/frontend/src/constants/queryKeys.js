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
    departments:  ['users', 'departments'],
    subsidiaries: ['users', 'subsidiaries'],
    sites:        ['users', 'sites'],
    subsidiarySites: ['users', 'subsidiary-sites'],
  },
  managers: ['users', 'managers'],
  stats: {
    admin: ['admin', 'stats'],
  },
  requestTypes: {
    root:   ['requestTypes'],
    detail: (id) => ['requestTypes', id],
    list:   (params) => ['requestTypes', 'list', params],
  },
  requestCategories: {
    root:   ['requestCategories'],
    detail: (id) => ['requestCategories', id],
    catalog: ['requestCategories', 'catalog'],
    admin:  ['requestCategories', 'admin'],
  },
  assignmentRules: {
    root: ['assignmentRules'],
  },
  rootTemplate: ['rootTemplate'],
  requests: {
    root:   ['requests'],
    detail: (id) => ['requests', id],
    list:   (params) => ['requests', 'list', params],
    pendingApproval: ['requests', 'pending-approval'],
    approvalHistory: ['requests', 'approval-history'],
  },
};
