/**
 * IT Portal — Backend API Test Suite
 * Run: node --env-file=.env scripts/verify-api.js
 * Requires the backend server to be running on port 3000.
 *
 * Design notes:
 *   - We perform exactly ONE successful login and reuse the cookie + response
 *     for all subsequent tests. This avoids hitting the rate limit (10/15min)
 *     during the test run itself.
 *   - Logout does NOT invalidate the JWT server-side (stateless JWT design).
 *     The cookie is cleared client-side (browser deletes it). This is correct
 *     behaviour; a token blacklist would be needed for server-side revocation.
 */

const BASE = 'http://localhost:3000';

// ─── Shared state (populated on first login) ──────────────────────────────────
let sessionCookie  = null;  // "token=eyJ..."
let rawSetCookie   = null;  // full Set-Cookie header from login
let loginBody      = null;  // parsed JSON response body from login
let passCount      = 0;
let failCount      = 0;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function section(title) {
  console.log(`\n── ${title}`);
}

async function test(label, fn) {
  try {
    const result = await fn();
    const pass = result?.pass !== false;
    if (pass) {
      console.log(`  ✅ ${label}`);
      passCount++;
    } else {
      console.log(`  ❌ ${label}`);
      if (result?.detail) console.log(`     ↳ ${result.detail}`);
      failCount++;
    }
  } catch (e) {
    console.log(`  ❌ ${label}`);
    console.log(`     ↳ ${e.message}`);
    failCount++;
  }
}

/** Minimal fetch wrapper — manually handles cookies (Node fetch has no cookie jar). */
async function req(method, path, { body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers['Cookie'] = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = null; }
  return { res, json, status: res.status };
}

// ─── Bootstrap: single login (avoids rate-limit exhaustion during tests) ─────
{
  const { res, json } = await req('POST', '/api/v1/auth/login', {
    body: { cin: '12345678', password: 'Employee@123' },
  });
  loginBody    = json;
  rawSetCookie = res.headers.get('set-cookie') ?? '';
  sessionCookie = rawSetCookie.split(';')[0]; // "token=eyJ..."
}

// ─── Test Suite ───────────────────────────────────────────────────────────────

console.log('\n╔══════════════════════════════════════════╗');
console.log('║  IT Portal — Backend API Test Suite      ║');
console.log('╚══════════════════════════════════════════╝');

// ── 1. Connectivity ───────────────────────────────────────────────────────────
section('1. Connectivity');

await test('GET /api/health → 200', async () => {
  const { status } = await req('GET', '/api/health');
  return { pass: status === 200 };
});

// ── 2. API Versioning ─────────────────────────────────────────────────────────
section('2. API Versioning');

await test('POST /api/auth/login (unversioned route) → 404', async () => {
  const { status } = await req('POST', '/api/auth/login', { body: { cin: '12345678', password: 'x' } });
  return { pass: status === 404 };
});

// ── 3. Zod Validation ─────────────────────────────────────────────────────────
section('3. Zod Validation (body)');

await test('Empty body → 400', async () => {
  const { status } = await req('POST', '/api/v1/auth/login', { body: {} });
  return { pass: status === 400 };
});

await test('Non-numeric CIN → 400', async () => {
  const { status } = await req('POST', '/api/v1/auth/login', { body: { cin: 'abc', password: 'test' } });
  return { pass: status === 400 };
});

await test('Missing password → 400', async () => {
  const { status } = await req('POST', '/api/v1/auth/login', { body: { cin: '12345678' } });
  return { pass: status === 400 };
});

await test('Validation error has { success: false, error: { message, fields[] } } shape', async () => {
  const { status, json } = await req('POST', '/api/v1/auth/login', { body: {} });
  const valid = status === 400
    && json?.success  === false
    && typeof json?.error?.message === 'string'
    && Array.isArray(json?.error?.fields)
    && json.error.fields.length > 0;
  return { pass: valid, detail: valid ? '' : JSON.stringify(json) };
});

// ── 4. Response Envelope Shape (from bootstrap login) ────────────────────────
section('4. Response Envelope Shape');

await test('Success responses have { success: true, data } shape', async () => {
  return {
    pass: loginBody?.success === true && 'data' in (loginBody ?? {}),
    detail: JSON.stringify(Object.keys(loginBody ?? {})),
  };
});

await test('Login response body has NO token field (token is in cookie only)', async () => {
  const hasToken = 'token' in (loginBody?.data ?? {}) || 'token' in (loginBody ?? {});
  return {
    pass: !hasToken,
    detail: hasToken ? '⚠️  Token found in response body — security issue!' : '',
  };
});

await test('Login response data contains user object with id and role', async () => {
  const user = loginBody?.data?.user;
  return {
    pass: !!user?.id && !!user?.role,
    detail: `data.user = ${JSON.stringify(user)}`,
  };
});

// ── 5. Cookie-Based Authentication ───────────────────────────────────────────
section('5. Cookie-Based Authentication');

await test('Login → Set-Cookie header present', async () => {
  return { pass: !!rawSetCookie, detail: rawSetCookie || 'No Set-Cookie header' };
});

await test('Cookie has HttpOnly flag', async () => {
  return {
    pass: rawSetCookie.toLowerCase().includes('httponly'),
    detail: rawSetCookie || 'No Set-Cookie header',
  };
});

await test('Cookie has SameSite attribute', async () => {
  return {
    pass: rawSetCookie.toLowerCase().includes('samesite'),
    detail: rawSetCookie || 'No Set-Cookie header',
  };
});

await test('Cookie has Max-Age (session expiry set)', async () => {
  return {
    pass: rawSetCookie.toLowerCase().includes('max-age'),
    detail: rawSetCookie || 'No Set-Cookie header',
  };
});

await test('GET /me without cookie → 401', async () => {
  const { status } = await req('GET', '/api/v1/auth/me');
  return { pass: status === 401 };
});

await test('GET /me with valid cookie → 200', async () => {
  const { status, json } = await req('GET', '/api/v1/auth/me', { cookie: sessionCookie });
  return {
    pass: status === 200 && json?.success === true,
    detail: status !== 200 ? `Got ${status}: ${JSON.stringify(json)}` : '',
  };
});

await test('GET /me response has full user profile', async () => {
  const { json } = await req('GET', '/api/v1/auth/me', { cookie: sessionCookie });
  const d = json?.data;
  return {
    pass: !!d?.id && !!d?.role && !!d?.fullName,
    detail: JSON.stringify(d),
  };
});

await test('POST /logout → 200 + sends expired Set-Cookie to clear browser cookie', async () => {
  const { status, res } = await req('POST', '/api/v1/auth/logout', { cookie: sessionCookie });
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
  const { status } = await req('GET', '/api/v1/auth/me', { cookie: sessionCookie });
  return {
    pass: status === 401,
    detail: status !== 401 ? `Got ${status} — sessionVersion check may not be working` : '',
  };
});

// ── 6. Invalid Credentials ────────────────────────────────────────────────────
section('6. Invalid Credentials');

await test('Wrong password → 401 (note: 429 means rate limit hit — restart server to reset)', async () => {
  const { status, json } = await req('POST', '/api/v1/auth/login', {
    body: { cin: '12345678', password: 'definitley-wrong-password' },
  });
  return {
    pass: status === 401,
    detail: status === 429
      ? 'Rate limit hit — stop the server and restart to reset the window'
      : `Got ${status}: ${JSON.stringify(json)}`,
  };
});

// ── 7. Rate Limiting ──────────────────────────────────────────────────────────
section('7. Rate Limiting');

await test('Login endpoint has RateLimit-Limit header (draft-7 format, value = 10)', async () => {
  const { res } = await req('POST', '/api/v1/auth/login', { body: { cin: '12345678' } });
  const limit = res.headers.get('ratelimit-limit');
  return {
    pass: limit === '10',
    detail: `RateLimit-Limit: ${limit ?? 'header not found'}`,
  };
});

// ── 8. Security Headers (Helmet) ──────────────────────────────────────────────
section('8. Security Headers (Helmet)');

await test('X-Content-Type-Options: nosniff', async () => {
  const { res } = await req('GET', '/api/health');
  return { pass: res.headers.get('x-content-type-options') === 'nosniff' };
});

await test('X-Frame-Options present', async () => {
  const { res } = await req('GET', '/api/health');
  const val = res.headers.get('x-frame-options');
  return { pass: !!val, detail: `X-Frame-Options: ${val ?? 'not found'}` };
});

await test('X-DNS-Prefetch-Control present', async () => {
  const { res } = await req('GET', '/api/health');
  const val = res.headers.get('x-dns-prefetch-control');
  return { pass: !!val, detail: `X-DNS-Prefetch-Control: ${val ?? 'not found'}` };
});

// ── 9. Inactive Account Login Guard ───────────────────────────────────────────
section('9. Inactive Account Login Guard');

// Requires admin session to deactivate the employee, then verify login is blocked
let adminCookieForGuardTest = null;
let employeeIdForGuardTest  = null;

{
  // Login as admin
  const { res, json } = await req('POST', '/api/v1/auth/login', {
    body: { cin: '11223344', password: 'ITAdmin@123' },
  });
  const raw = res.headers.get('set-cookie') ?? '';
  adminCookieForGuardTest = raw.split(';')[0];

  // Get employee ID
  const listRes = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: adminCookieForGuardTest });
  employeeIdForGuardTest = listRes.json?.data?.[0]?.id ?? null;
}

await test('Deactivated user login → 401 (blocked at login, not just on protected routes)', async () => {
  if (!employeeIdForGuardTest || !adminCookieForGuardTest) {
    return { pass: false, detail: 'Could not get admin cookie or employee ID' };
  }

  // Deactivate the employee
  await req('PATCH', `/api/v1/users/${employeeIdForGuardTest}/status`, {
    cookie: adminCookieForGuardTest,
    body: { isActive: false },
  });

  // Try to login as the deactivated employee
  const { status } = await req('POST', '/api/v1/auth/login', {
    body: { cin: '12345678', password: 'Employee@123' },
  });

  // Cleanup — reactivate so other test runs aren't affected
  await req('PATCH', `/api/v1/users/${employeeIdForGuardTest}/status`, {
    cookie: adminCookieForGuardTest,
    body: { isActive: true },
  });

  return { pass: status === 401, detail: `Login returned ${status} (expected 401)` };
});

// ── Summary ───────────────────────────────────────────────────────────────────
const total = passCount + failCount;
console.log('\n╔══════════════════════════════════════════╗');
console.log(`║  ${passCount}/${total} passed  (${failCount} failed)`.padEnd(44) + '║');
console.log('╚══════════════════════════════════════════╝\n');

if (failCount > 0) process.exit(1);
