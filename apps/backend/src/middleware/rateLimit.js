import rateLimit from 'express-rate-limit';

/**
 * Login rate limiter — brute-force protection.
 * Max 10 attempts per IP per 15 minutes.
 */
export const loginRateLimit = rateLimit({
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
export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { message: 'Too many requests. Please slow down.' },
  },
});
