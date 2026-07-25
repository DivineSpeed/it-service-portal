/**
 * fieldLimits.js — `maxLength` caps for free-text inputs, mirroring the
 * backend Zod schema that actually enforces each one server-side. One
 * source per field so a UI cap can't silently drift from the schema that's
 * the real authority — if the backend cap changes, update it here once
 * instead of hunting down every input that copied the old number.
 */

// Mirrors users.schema.js's ListUsersQuerySchema.search and
// requests.schema.js's listRequestsQuerySchema.search/q — the one search
// box shared by every admin toolbar (ToolbarSearchInput).
export const SEARCH_MAX_LENGTH = 200;

// Mirrors users.schema.js's UpdateProfileSchema.
export const PROFILE_TEXT_MAX_LENGTH = 200;       // fullName / department / jobTitle
export const PROFILE_SHORT_TEXT_MAX_LENGTH = 80;  // subsidiary / site

// Mirrors request-categories.schema.js.
export const CATEGORY_NAME_MAX_LENGTH = 80;

// Mirrors request-types.schema.js.
export const REQUEST_TYPE_NAME_MAX_LENGTH = 120;

// Mirrors both request-categories.schema.js and request-types.schema.js —
// both cap `description` at the same length.
export const CATALOG_DESCRIPTION_MAX_LENGTH = 2000;
