/**
 * bootstrap.js — exactly ONE successful login, reused across
 * envelope-and-cookies.js's tests. Avoids hitting the rate limit during the
 * test run itself if DISABLE_RATE_LIMIT isn't set.
 */

export async function bootstrap(h) {
  const { req } = h;
  const { res, json } = await req('POST', '/api/v1/auth/login', {
    body: { cin: '12345678', password: 'Employee@123' },
  });
  const rawSetCookie = res.headers.get('set-cookie') ?? '';
  return {
    loginBody: json,
    rawSetCookie,
    sessionCookie: rawSetCookie.split(';')[0], // "token=eyJ..."
  };
}
