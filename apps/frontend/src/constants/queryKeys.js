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
    itAdmins: ['users', 'it-admins'],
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
  // No shared `root` — the admin/dispatcher queue and an employee/manager's
  // own request list used to both key off one, which meant invalidating
  // either invalidated both (React Query prefix-matches). Each list gets
  // its own key so a mutation only invalidates what it actually changed.
  requests: {
    detail: (id) => ['requests', id],
    queue:  ['requests', 'queue'],
    myRequests: ['requests', 'my-requests'],
    pendingApproval: ['requests', 'pending-approval'],
    approvalHistory: ['requests', 'approval-history'],
  },
};
