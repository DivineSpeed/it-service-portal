import rateLimit from 'express-rate-limit';

// Local-dev/test escape hatch only — never set this in a real deployment.
// The verify-*.js scripts log in as many different seeded accounts across a
// short window and would otherwise trip the login limiter well before
// finishing a full run.
const disabled = process.env.DISABLE_RATE_LIMIT === 'true';

function noopMiddleware(req, res, next) { next(); }

/**
 * Login rate limiter — brute-force protection.
 * Max 10 attempts per IP per 15 minutes.
 */
export const loginRateLimit = disabled ? noopMiddleware : rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'Too many login attempts. Please try again in 15 minutes.',
    },
  },
});

/**
 * General API rate limiter.
 * Max 200 requests per IP per minute.
 */
export const apiRateLimit = disabled ? noopMiddleware : rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'Too many requests. Please slow down.' },
  },
});
