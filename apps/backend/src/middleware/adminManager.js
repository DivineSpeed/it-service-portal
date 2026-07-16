import { isAdminManager } from '../lib/authz.js';

/**
 * Guard: only an AdminManager (IT_ADMINISTRATOR + MANAGER — the Heads of
 * IT) can access. Replaces the retired jobTitle-gated "IT Dispatcher" guard.
 */
export function requireAdminManager(req, res, next) {
  if (!isAdminManager(req.user)) {
    return res.status(403).json({ success: false, error: { message: 'Insufficient permissions' } });
  }
  next();
}
