/**
 * bootstrap.js — logs in IT Admin + Employee, then Authorization Guards
 * (section 1), which only need those two cookies.
 *
 * Test accounts (from infra/ldap/seed.ldif):
 *   IT Admin  — CIN: 11223344  password: ITAdmin@123
 *   Employee  — CIN: 12345678  password: Employee@123
 */

export async function bootstrap(h) {
  const { test, section, req } = h;

  console.log('\n── Bootstrap: logging in as IT Admin and Employee');

  const ctx = { adminCookie: null, employeeCookie: null, adminId: null, employeeId: null };

  {
    const { res, json } = await req('POST', '/api/v1/auth/login', {
      body: { cin: '11223344', password: 'ITAdmin@123' },
    });
    const cookie = res.headers.get('set-cookie') ?? '';
    ctx.adminCookie = cookie.split(';')[0];

    if (!ctx.adminCookie || json?.success !== true) {
      console.error('  ✗ IT Admin login failed — aborting test run.');
      console.error('    Make sure the server is running and LDAP is seeded.');
      process.exit(1);
    }
    console.log('  ✓ Logged in as IT Admin');
  }

  {
    const { json } = await req('GET', '/api/v1/auth/me', { cookie: ctx.adminCookie });
    ctx.adminId = json?.data?.user?.id ?? null;
    console.log(`  ✓ Admin user ID: ${ctx.adminId}`);
  }

  {
    // Pre-check: if the employee was deactivated by a previous crashed run, reactivate them first
    const listRes = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: ctx.adminCookie });
    const emp = listRes.json?.data?.[0];
    if (emp && emp.isActive === false) {
      await req('PATCH', `/api/v1/users/${emp.id}/status`, {
        cookie: ctx.adminCookie, body: { isActive: true },
      });
      console.log('  ⚠  Employee was deactivated from a previous run — reactivated.');
    }

    const { res, json } = await req('POST', '/api/v1/auth/login', {
      body: { cin: '12345678', password: 'Employee@123' },
    });
    const cookie = res.headers.get('set-cookie') ?? '';
    ctx.employeeCookie = cookie.split(';')[0];

    if (!ctx.employeeCookie || json?.success !== true) {
      console.error('  ✗ Employee login failed — aborting.');
      process.exit(1);
    }
    console.log('  ✓ Logged in as Employee');
  }

  section('1. Authorization Guards');

  await test('GET /users without cookie → 401', async () => {
    const { status } = await req('GET', '/api/v1/users');
    return { pass: status === 401 };
  });

  await test('GET /users with Employee cookie → 403 (insufficient role)', async () => {
    const { status } = await req('GET', '/api/v1/users', { cookie: ctx.employeeCookie });
    return { pass: status === 403, detail: `Got ${status}` };
  });

  await test('GET /users with Admin cookie → 200', async () => {
    const { status } = await req('GET', '/api/v1/users', { cookie: ctx.adminCookie });
    return { pass: status === 200, detail: `Got ${status}` };
  });

  return ctx;
}
