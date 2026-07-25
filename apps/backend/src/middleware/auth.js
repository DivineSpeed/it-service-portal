import jwt from 'jsonwebtoken';
import { UserModel } from '../models/user.model.js';
import { COOKIE_NAME } from '../lib/constants.js';
import { ERROR_CODES } from '../lib/api/error-codes.js';

/**
 * Sends a consistent 401 JSON body with an optional machine-readable code.
 */
function sendAuthError(res, message, code) {
  return res.status(401).json({
    success: false,
    error: {
      message,
      ...(code && { code }),
    },
  });
}

/**
 * Reads the JWT from the httpOnly cookie, verifies its signature,
 * and checks the session version to detect server-side logouts.
 *
 * Session version pattern:
 *   JWT payload carries `sv` (sessionVersion at time of login).
 *   On logout, the user's sessionVersion is incremented in the DB.
 *   Any token with a lower sv is immediately rejected — no blacklist needed.
 */
export async function authenticate(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];

  if (!token) {
    return sendAuthError(res, 'Authentication required');
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    return sendAuthError(
      res,
      expired
        ? 'Your session has expired. Please log in again.'
        : 'Invalid or expired session. Please log in again.',
      expired ? ERROR_CODES.SESSION_EXPIRED : undefined,
    );
  }

  const user = await UserModel.findForSession(payload.sub);

  if (!user) {
    return sendAuthError(res, 'User not found, inactive, or deleted', ERROR_CODES.USER_NOT_FOUND);
  }

  if (!user.isActive) {
    return sendAuthError(
      res,
      'Your account has been deactivated. Please contact IT support.',
      ERROR_CODES.ACCOUNT_INACTIVE,
    );
  }

  if (user.deletedAt !== null) {
    return sendAuthError(
      res,
      'Your account has been removed. Please contact IT support.',
      ERROR_CODES.ACCOUNT_DELETED,
    );
  }

  // Session version check — rejects any token issued before the last logout.
  if (payload.sv !== user.sessionVersion) {
    return sendAuthError(
      res,
      'Session has been invalidated. Please log in again.',
      ERROR_CODES.SESSION_EXPIRED,
    );
  }

  req.user = user;
  next();
}
