import { z } from 'zod';
import { dateRangeRefinement } from '../../lib/dateRange.js';

export const getStatsQuerySchema = z.object({
  submittedFrom: z.coerce.date().optional(),
  submittedTo: z.coerce.date().optional(),
}).refine(...dateRangeRefinement({ fromKey: 'submittedFrom', toKey: 'submittedTo' }));
