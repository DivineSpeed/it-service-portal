import { isDispatcher } from '../lib/authz.js';

/**
 * Guard: only the IT dispatcher can access.
 * Dispatcher identity is based on canonical AD jobTitle (exact match).
 */
export function requireDispatcher(req, res, next) {
  if (!isDispatcher(req.user)) {
    return res.status(403).json({ success: false, error: { message: 'Insufficient permissions' } });
  }
  next();
}

