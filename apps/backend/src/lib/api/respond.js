/**
 * Standard response helpers.
 * Every controller uses these — never call res.json() manually.
 *
 * Shapes:
 *   Success:    { success: true,  data: <payload> }
 *   Paginated:  { success: true,  data: [...],    meta: { total, page, limit, totalPages } }
 *   (Errors handled by global error handler in app.js)
 */

export function sendSuccess(res, data, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data });
}

export function sendPaginated(res, data, { total, page, limit }) {
  return res.json({
    success: true,
    data,
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
}
