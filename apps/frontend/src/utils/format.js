/**
 * format.js — shared pure formatting utilities.
 *
 * Centralised here so every module uses the same output format
 * for dates, IDs, and other display values. Never duplicated inline.
 */

/**
 * Format an ISO date string to a readable local date.
 * @param {string|null} iso
 * @returns {string|null}
 */
export function formatDate(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

/**
 * Format an ISO date string to a readable local date + time.
 * @param {string|null} iso
 * @returns {string|null}
 */
export function formatDateTime(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/**
 * Format an ISO date as a relative time string in the given locale.
 * Falls back to formatDate() for anything older than 7 days.
 *
 * Examples (en): "just now", "5 minutes ago", "3 hours ago", "2 days ago"
 * Examples (fr): "il y a 5 minutes", "il y a 3 heures", "il y a 2 jours"
 *
 * @param {string|null} iso
 * @param {string}      [locale]  — BCP-47 tag, e.g. 'fr' or 'en'. Defaults to the browser locale.
 * @returns {string|null}
 */
export function formatRelativeTime(iso, locale) {
  if (!iso) return null;
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  const rtf = new Intl.RelativeTimeFormat(locale || undefined, { numeric: 'auto' });
  if (m  <  1) return rtf.format(0,  'seconds');
  if (m  < 60) return rtf.format(-m, 'minutes');
  if (h  < 24) return rtf.format(-h, 'hours');
  if (d  <  7) return rtf.format(-d, 'days');
  return formatDate(iso);
}

/**
 * Format an ISO date as a compact elapsed-time string — "5m", "2h 15m", "3d 5h".
 * Used wherever a table shows a fixed-width "age" column (paired with a
 * hover tooltip showing the real date via formatDate/formatDateTime).
 * @param {string|null} iso
 * @returns {string}
 */
export function formatAge(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(totalMinutes / (60 * 24));
  const h = Math.floor((totalMinutes - d * 60 * 24) / 60);
  const m = totalMinutes % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/**
 * Mask all but the last `visibleChars` characters of a string.
 * maskId('12345678', 3) → '*****678'
 * Used for CIN, phone numbers, national IDs, etc.
 *
 * @param {string|null} value
 * @param {number} visibleChars
 * @returns {string}
 */
export function maskId(value, visibleChars = 3) {
  if (!value) return '—';
  const s = String(value);
  if (s.length <= visibleChars) return s;
  return '*'.repeat(s.length - visibleChars) + s.slice(-visibleChars);
}
