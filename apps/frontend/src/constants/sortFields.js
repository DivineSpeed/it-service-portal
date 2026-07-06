/**
 * sortFields.js — user list sort constants (mirrors backend USER_SORT_FIELDS).
 */

export const SORT_BY = Object.freeze({
  FULL_NAME:   'fullName',
  DEPARTMENT:  'department',
  ROLE:        'role',
  IS_ACTIVE:   'isActive',
  LAST_LOGIN:  'lastLoginAt',
  CREATED_AT:  'createdAt',
});

export const SORT_ORDER = Object.freeze({
  ASC:  'asc',
  DESC: 'desc',
});

/** Default sort when the page loads */
export const DEFAULT_SORT = Object.freeze({
  sortBy:    SORT_BY.FULL_NAME,
  sortOrder: SORT_ORDER.ASC,
});
