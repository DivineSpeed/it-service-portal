import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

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
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: 'Authentication required' },
    });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      success: false,
      error: { message: 'Invalid or expired session. Please log in again.' },
    });
  }

  const user = await prisma.user.findUnique({
    where:  { id: payload.sub },
    select: { id: true, role: true, isActive: true, deletedAt: true, sessionVersion: true },
  });

  if (!user || !user.isActive || user.deletedAt !== null) {
    return res.status(401).json({
      success: false,
      error: { message: 'User not found, inactive, or deleted' },
    });
  }

  // Session version check — rejects any token issued before the last logout.
  // payload.sv is the version embedded at login; user.sessionVersion is current.
  if (payload.sv !== user.sessionVersion) {
    return res.status(401).json({
      success: false,
      error: { message: 'Session has been invalidated. Please log in again.' },
    });
  }

  req.user = user;
  next();
}
