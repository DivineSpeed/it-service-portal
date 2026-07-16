/**
 * avatar.js — shared avatar utilities.
 *
 * Centralised here so all modules render user avatars consistently.
 * Never duplicate AVATAR_BG or initials() inline in a component.
 */

import { ROLES } from '../constants/roles';

/**
 * Background colour per role, used for Avatar components.
 * Matches the brand palette defined in the design system.
 */
export const AVATAR_BG = {
  [ROLES.EMPLOYEE]:         '#2f6b4f',   /* muted green — distinct from Manager's blue-navy */
  [ROLES.MANAGER]:          '#014c73',   /* brand-navy   */
  [ROLES.IT_ADMINISTRATOR]: '#b45309',   /* amber-700    */
  _default:                 '#7c6e65',   /* brand-warm   */
};

/**
 * Convert one of the AVATAR_BG hex colors to an rgba() string at a given
 * alpha — lets badges/tints derive their color directly from the same
 * source as the avatar background instead of a separately maintained token,
 * so the two can never drift out of sync again (see RoleBadge).
 * @param {string} hex — e.g. "#2f6b4f"
 * @param {number} alpha — 0–1
 */
export function hexToRgba(hex, alpha) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Compute 1–2 letter initials from a full name.
 * "Ahmed Ben Ali" → "AA"   |   "Sana" → "S"   |   "" → "?"
 *
 * @param {string} name
 * @returns {string}
 */
export function initials(name = '') {
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length < 2) return (parts[0]?.[0] ?? '?').toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
