/**
 * inactive-account-guard.js — a deactivated account can't log in, not just
 * be blocked on protected routes. Does its own admin login (independent of
 * the employee login in bootstrap.js) and restores the employee's status.
 */

export async function runInactiveAccountGuardTests(h) {
  const { test, section, req } = h;

  section('9. Inactive Account Login Guard');

  let adminCookieForGuardTest = null;
  let employeeIdForGuardTest = null;

  {
    const { res } = await req('POST', '/api/v1/auth/login', {
      body: { cin: '11223344', password: 'ITAdmin@123' },
    });
    const raw = res.headers.get('set-cookie') ?? '';
    adminCookieForGuardTest = raw.split(';')[0];

    const listRes = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: adminCookieForGuardTest });
    employeeIdForGuardTest = listRes.json?.data?.[0]?.id ?? null;
  }

  await test('Deactivated user login → 401 (blocked at login, not just on protected routes)', async () => {
    if (!employeeIdForGuardTest || !adminCookieForGuardTest) {
      return { pass: false, detail: 'Could not get admin cookie or employee ID' };
    }

    await req('PATCH', `/api/v1/users/${employeeIdForGuardTest}/status`, {
      cookie: adminCookieForGuardTest,
      body: { isActive: false },
    });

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
}
