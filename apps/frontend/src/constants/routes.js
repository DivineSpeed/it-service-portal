/**
 * routes.js — single source of truth for every route *path* the app
 * navigates to (`navigate()`, `<Link to>`, `<Navigate to>`, nav menus,
 * `ROLE_HOME_ROUTES`). Mirrors the route tree defined in `router/index.jsx`
 * — that file still owns the actual nested route *segments* (react-router's
 * children need relative strings, not absolute paths), but every absolute
 * path anyone else needs should come from here, not be retyped.
 *
 * Renaming a route: update the value here AND the matching relative segment
 * in `router/index.jsx` — nothing else needs to change, since every
 * consumer (layouts, guards, pages) imports from here.
 *
 * Static leaves are plain strings. Parameterized leaves are functions that
 * build the real path from concrete values, e.g.:
 *   ROUTES.admin.requestCatalog.category(categoryId)
 */

export const ROUTES = {
  root: '/',
  login: '/login',
  forbidden: '/403',

  employee: {
    root: '/employee',
    requests: '/employee/requests',
    newRequest: '/employee/requests/new',
    newRequestCategory: (categoryId) => `/employee/requests/new/${categoryId}`,
    newRequestType: (categoryId, typeId) => `/employee/requests/new/${categoryId}/${typeId}`,
    workstation: '/employee/workstation',
    access: '/employee/access',
    knowledge: '/employee/knowledge',
    notifications: '/employee/notifications',
  },

  manager: {
    root: '/manager',
    requests: '/manager/requests',
    newRequest: '/manager/requests/new',
    newRequestCategory: (categoryId) => `/manager/requests/new/${categoryId}`,
    newRequestType: (categoryId, typeId) => `/manager/requests/new/${categoryId}/${typeId}`,
    approvals: '/manager/approvals',
    history: '/manager/history',
    team: '/manager/team',
    workstation: '/manager/workstation',
    access: '/manager/access',
    knowledge: '/manager/knowledge',
    notifications: '/manager/notifications',
  },

  admin: {
    root: '/admin',
    dashboard: '/admin/dashboard',
    users: '/admin/users',
    approvals: '/admin/approvals',
    history: '/admin/history',
    team: '/admin/team',
    myRequests: '/admin/my-requests',
    newMyRequest: '/admin/my-requests/new',
    newMyRequestCategory: (categoryId) => `/admin/my-requests/new/${categoryId}`,
    newMyRequestType: (categoryId, typeId) => `/admin/my-requests/new/${categoryId}/${typeId}`,
    requestsQueue: '/admin/requests',
    assignmentRules: '/admin/assignment-rules',
    workstations: '/admin/workstations',
    access: '/admin/access',
    knowledge: '/admin/knowledge',
    notifications: '/admin/notifications',

    // Catalog/routing management — gated by RequireAdminManager in router/index.jsx.
    requestCatalog: {
      root: '/admin/request-catalog',
      approvalPresets: '/admin/request-catalog/approval-presets',
      rootTemplate: '/admin/request-catalog/root-template',
      category: (categoryId) => `/admin/request-catalog/${categoryId}`,
      newType: (categoryId) => `/admin/request-catalog/${categoryId}/types/new`,
      viewType: (categoryId, typeId) => `/admin/request-catalog/${categoryId}/types/${typeId}`,
      editType: (categoryId, typeId) => `/admin/request-catalog/${categoryId}/types/${typeId}/edit`,
    },
  },
};
