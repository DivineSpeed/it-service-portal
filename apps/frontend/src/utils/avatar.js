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
  [ROLES.EMPLOYEE]:         '#33596c',   /* brand-slate  */
  [ROLES.MANAGER]:          '#014c73',   /* brand-navy   */
  [ROLES.IT_ADMINISTRATOR]: '#b45309',   /* amber-700    */
  _default:                 '#7c6e65',   /* brand-warm   */
};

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
