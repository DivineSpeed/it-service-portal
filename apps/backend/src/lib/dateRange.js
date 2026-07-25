/**
 * Shared Date-Range Validation
 *
 * Used by any query schema that accepts a `{from, to}` date-range pair, to
 * reject an inverted range (`to` before `from`) at the schema level instead
 * of silently returning an empty/nonsensical result set.
 *
 * Usage:
 *   import { dateRangeRefinement } from '../../lib/dateRange.js';
 *   export const myQuerySchema = z.object({
 *     submittedFrom: z.coerce.date().optional(),
 *     submittedTo:   z.coerce.date().optional(),
 *   }).refine(...dateRangeRefinement({ fromKey: 'submittedFrom', toKey: 'submittedTo' }));
 */

/**
 * Builds a Zod `.refine()` predicate + config pair enforcing `to >= from`
 * for a given pair of optional date keys on an object schema. Spread the
 * result as `.refine(...dateRangeRefinement({ fromKey, toKey }))`.
 *
 * @param {{ fromKey: string, toKey: string }} keys
 * @returns {[(data: object) => boolean, { message: string, path: string[] }]}
 */
export function dateRangeRefinement({ fromKey, toKey }) {
  return [
    (data) => {
      const from = data[fromKey];
      const to = data[toKey];
      if (!from || !to) return true;
      return to >= from;
    },
    { message: `${toKey} must be on or after ${fromKey}`, path: [toKey] },
  ];
}
