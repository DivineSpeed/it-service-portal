/**
 * @file pagination.js
 * JSDoc typedefs for paginated API responses.
 * No runtime cost — purely IDE tooling.
 */

/**
 * Standard paginated response wrapper.
 *
 * @template T
 * @typedef {Object} PaginatedResponse
 * @property {T[]}   data       - Array of items for the current page
 * @property {number} total     - Total matching records across all pages
 * @property {number} page      - Current page number (1-indexed)
 * @property {number} limit     - Items per page
 * @property {number} totalPages - Total number of pages
 */

/**
 * User list item — same shape as the User profile but returned in lists.
 * Matches `userProfileSelect` in backend/src/models/user.model.js.
 *
 * @typedef {import('./user').User} UserListItem
 */
