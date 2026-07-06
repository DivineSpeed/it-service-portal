/**
 * bulkActions.js — bulk user action type constants.
 *
 * Used by BulkActionBar → UsersPage handleBulkAction switch.
 */

export const BULK_ACTION = Object.freeze({
  ACTIVATE:   'activate',
  DEACTIVATE: 'deactivate',
  LOGOUT:     'logout',
  DELETE:     'delete',
  ROLE:       'role',
  MANAGER:    'manager',
});
