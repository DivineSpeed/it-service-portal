import { userHasAnyRole } from '../lib/roles.js';

/**
 * Role guard factory — passes if the user holds ANY of the given roles
 * (User.role is a Role[] multi-role set, e.g. the Heads of IT hold both
 * IT_ADMINISTRATOR and MANAGER).
 * Always use AFTER authenticate middleware.
 *
 * Example:
 *   router.delete('/users/:id', authenticate, requireRole('IT_ADMINISTRATOR'), handler);
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: { message: 'Authentication required' } });
    }
    if (!userHasAnyRole(req.user, allowedRoles)) {
      return res.status(403).json({ success: false, error: { message: 'Insufficient permissions' } });
    }
    next();
  };
}
