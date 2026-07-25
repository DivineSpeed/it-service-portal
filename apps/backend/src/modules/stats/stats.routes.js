/**
 * Stats Routes
 *
 * GET /api/v1/stats  → admin dashboard aggregate metrics
 *
 * All routes require authentication + IT_ADMINISTRATOR role.
 * As new modules ship, add their stat endpoints here.
 */

import { Router }      from 'express';
import { authenticate }  from '../../middleware/auth.js';
import { requireRole }   from '../../middleware/roles.js';
import { validateQuery } from '../../middleware/validate.js';
import { ROLES }         from '../../lib/roles.js';
import { getStats }      from './stats.controller.js';
import { getStatsQuerySchema } from './stats.schema.js';

const router = Router();

router.use(authenticate, requireRole(ROLES.IT_ADMINISTRATOR));

router.get('/', validateQuery(getStatsQuerySchema), getStats);

export default router;
