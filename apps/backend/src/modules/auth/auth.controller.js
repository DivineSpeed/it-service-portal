import prisma from '../../lib/prisma.js';
import { sendSuccess } from '../../lib/respond.js';
import * as authService from './auth.service.js';

// Cookie name — single source of truth
const COOKIE_NAME = 'token';
const isProd = process.env.NODE_ENV === 'production';

// Cookie options — httpOnly means JS cannot read this
const cookieOptions = {
  httpOnly: true,
  secure:   isProd,                         // HTTPS only in production
  sameSite: isProd ? 'strict' : 'lax',     // strict in prod, lax in dev
  maxAge:   8 * 60 * 60 * 1000,            // 8 hours — matches JWT expiry
  path:     '/',
};

export async function login(req, res, next) {
  try {
    const { cin, password } = req.body;
    const { token, user } = await authService.login(String(cin), password);

    // Put token in httpOnly cookie — never in the response body
    res.cookie(COOKIE_NAME, token, cookieOptions);

    // Only return user profile to the client
    sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await authService.getMe(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: { message: 'User not found' } });
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    // Increment sessionVersion — any JWT carrying the old version is now rejected.
    // This is what makes logout truly server-side without a token blacklist.
    await prisma.user.update({
      where: { id: req.user.id },
      data:  { sessionVersion: { increment: 1 } },
    });

    // Tell the browser to delete the cookie
    res.clearCookie(COOKIE_NAME, { path: '/' });
    sendSuccess(res, { message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}
