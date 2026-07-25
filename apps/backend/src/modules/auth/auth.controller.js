import { sendSuccess } from '../../lib/api/respond.js';
import * as authService from './auth.service.js';
import { COOKIE_NAME, JWT_COOKIE_MAX_AGE_MS } from '../../lib/constants.js';

const isProd = process.env.NODE_ENV === 'production';

const cookieOptions = {
  httpOnly: true,
  secure:   isProd,
  sameSite: isProd ? 'strict' : 'lax',
  maxAge:   JWT_COOKIE_MAX_AGE_MS,
  path:     '/',
};

export async function login(req, res, next) {
  try {
    const { cin, password } = req.body;
    const { token, user } = await authService.login(String(cin), password);

    res.cookie(COOKIE_NAME, token, cookieOptions);
    sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await authService.getMe(req.user.id);
    sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    await authService.logout(req.user.id);
    res.clearCookie(COOKIE_NAME, { path: '/' });
    sendSuccess(res, { message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}
