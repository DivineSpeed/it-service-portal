/**
 * Stats Controller — handles GET /api/v1/stats
 */

import { sendSuccess } from '../../lib/api/respond.js';
import { getAdminStats } from './stats.service.js';

/**
 * GET /api/v1/stats
 * Returns admin dashboard aggregate metrics.
 * Response is cached in Redis — typically served in <5ms on cache hit.
 */
export async function getStats(req, res, next) {
  try {
    const { submittedFrom, submittedTo } = req.query;
    const stats = await getAdminStats({ submittedFrom, submittedTo }, req.user);
    sendSuccess(res, stats);
  } catch (err) {
    next(err);
  }
}
