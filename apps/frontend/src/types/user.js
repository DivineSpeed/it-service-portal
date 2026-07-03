/**
 * @file user.js
 * Frontend type definitions for the User entity.
 *
 * These JSDoc typedefs give VSCode autocomplete and inline docs across
 * the entire frontend without requiring TypeScript.
 *
 * Usage:
 *   Import the typedef file in any JS file where you want type hints:
 *   import '../types/user';    // side-effect import — no runtime cost
 *
 *   Or annotate inline:
 *   @param {import('../types/user').User} user
 */

/**
 * Public user profile — returned alongside a login response.
 * Matches `userPublicSelect` in backend/src/models/user.model.js.
 *
 * @typedef {Object} UserPublic
 * @property {string}   id         - UUID primary key
 * @property {string}   fullName   - Display name (from LDAP)
 * @property {string}   email      - Corporate email
 * @property {UserRole} role       - Access role
 * @property {string|null} department - Organizational department
 * @property {string|null} jobTitle   - Job title
 */

/**
 * Full user profile — returned from GET /auth/me.
 * Matches `userProfileSelect` in backend/src/models/user.model.js.
 * Extends UserPublic with account-status and identity fields.
 *
 * @typedef {Object} User
 * @property {string}   id           - UUID primary key
 * @property {string}   fullName     - Display name (from LDAP)
 * @property {string}   email        - Corporate email
 * @property {UserRole} role         - Access role
 * @property {string|null} department   - Organizational department
 * @property {string|null} jobTitle     - Job title
 * @property {string|null} cin          - National ID (CIN)
 * @property {string}   username     - LDAP uid
 * @property {boolean}  isActive     - Account is not disabled
 * @property {string|null} lastLoginAt  - ISO date string of last login
 * @property {string}   createdAt    - ISO date string of account creation
 */

/**
 * User access role — mirrors the Prisma Role enum in schema.prisma.
 *
 * @typedef {'EMPLOYEE' | 'MANAGER' | 'IT_ADMINISTRATOR'} UserRole
 */
