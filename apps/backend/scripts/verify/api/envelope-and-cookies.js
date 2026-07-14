/**
 * envelope-and-cookies.js — response envelope shape (from the bootstrap
 * login) + cookie-based auth (HttpOnly/SameSite/Max-Age, /me, logout,
 * server-side session invalidation via sessionVersion).
 *
 * Ends by logging out — ctx.sessionCookie is intentionally dead afterward,
 * matching what the last test in this file itself verifies.
 */

export async function runEnvelopeAndCookieTests(h, ctx) {
  const { test, section, req } = h;

  section('4. Response Envelope Shape');

  await test('Success responses have { success: true, data } shape', async () => {
    return {
      pass: ctx.loginBody?.success === true && 'data' in (ctx.loginBody ?? {}),
      detail: JSON.stringify(Object.keys(ctx.loginBody ?? {})),
    };
  });

  await test('Login response body has NO token field (token is in cookie only)', async () => {
    const hasToken = 'token' in (ctx.loginBody?.data ?? {}) || 'token' in (ctx.loginBody ?? {});
    return {
      pass: !hasToken,
      detail: hasToken ? '⚠️  Token found in response body — security issue!' : '',
    };
  });

  await test('Login response data contains user object with id and role', async () => {
    const user = ctx.loginBody?.data?.user;
    return {
      pass: !!user?.id && !!user?.role,
      detail: `data.user = ${JSON.stringify(user)}`,
    };
  });

  section('5. Cookie-Based Authentication');

  await test('Login → Set-Cookie header present', async () => {
    return { pass: !!ctx.rawSetCookie, detail: ctx.rawSetCookie || 'No Set-Cookie header' };
  });

  await test('Cookie has HttpOnly flag', async () => {
    return {
      pass: ctx.rawSetCookie.toLowerCase().includes('httponly'),
      detail: ctx.rawSetCookie || 'No Set-Cookie header',
    };
  });

  await test('Cookie has SameSite attribute', async () => {
    return {
      pass: ctx.rawSetCookie.toLowerCase().includes('samesite'),
      detail: ctx.rawSetCookie || 'No Set-Cookie header',
    };
  });

  await test('Cookie has Max-Age (session expiry set)', async () => {
    return {
      pass: ctx.rawSetCookie.toLowerCase().includes('max-age'),
      detail: ctx.rawSetCookie || 'No Set-Cookie header',
    };
  });

  await test('GET /me without cookie → 401', async () => {
    const { status } = await req('GET', '/api/v1/auth/me');
    return { pass: status === 401 };
  });

  await test('GET /me with valid cookie → 200', async () => {
    const { status, json } = await req('GET', '/api/v1/auth/me', { cookie: ctx.sessionCookie });
    return {
      pass: status === 200 && json?.success === true,
      detail: status !== 200 ? `Got ${status}: ${JSON.stringify(json)}` : '',
    };
  });

  await test('GET /me response has full user profile', async () => {
    const { json } = await req('GET', '/api/v1/auth/me', { cookie: ctx.sessionCookie });
    const d = json?.data?.user;
    return {
      pass: !!d?.id && !!d?.role && !!d?.fullName,
      detail: JSON.stringify(d),
    };
  });

  await test('POST /logout → 200 + sends expired Set-Cookie to clear browser cookie', async () => {
    const { status, res } = await req('POST', '/api/v1/auth/logout', { cookie: ctx.sessionCookie });
    const setCookie = res.headers.get('set-cookie') ?? '';
    const cleared = setCookie.includes('1970') || setCookie.toLowerCase().includes('max-age=0');
    return {
      pass: status === 200 && cleared,
      detail: status !== 200 ? `Got ${status}` : (cleared ? '' : `Set-Cookie after logout: ${setCookie}`),
    };
  });

  await test('GET /me after logout → 401 (sessionVersion incremented — true server-side invalidation)', async () => {
    // After logout, sessionVersion was incremented in the DB.
    // The old cookie still has the JWT with the old sv — middleware rejects it.
    const { status, json } = await req('GET', '/api/v1/auth/me', { cookie: ctx.sessionCookie });
    return {
      pass: status === 401 && json?.error?.code === 'SESSION_EXPIRED',
      detail: status !== 401
        ? `Got ${status} — sessionVersion check may not be working`
        : `error.code=${json?.error?.code ?? 'missing'}`,
    };
  });
}
