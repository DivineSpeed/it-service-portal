import { DISPATCHER_TITLE } from '../lib/constants.js';

/**
 * Guard: only the IT dispatcher can access.
 * Dispatcher identity is based on canonical AD jobTitle (exact match).
 */
export function requireDispatcher(req, res, next) {
  const title = req.user?.jobTitle ?? '';
  if (title !== DISPATCHER_TITLE) {
    return res.status(403).json({ success: false, error: { message: 'Insufficient permissions' } });
  }
  next();
}

