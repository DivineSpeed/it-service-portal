/** force-logout-and-audit.js — PATCH /users/:id/force-logout + GET /users/:id/audit. */

export async function runForceLogoutAndAuditTests(h, ctx) {
  const { test, section, req } = h;

  section('6. Force Logout — PATCH /api/v1/users/:id/force-logout');

  await test('Self force-logout → 400', async () => {
    const { status, json } = await req('PATCH', `/api/v1/users/${ctx.adminId}/force-logout`, {
      cookie: ctx.adminCookie,
    });
    return { pass: status === 400, detail: json?.error?.message };
  });

  await test('Force logout employee → 200 + message', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID available' };
    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/force-logout`, {
      cookie: ctx.adminCookie,
    });
    return {
      pass: status === 200 && typeof json?.data?.message === 'string',
      detail: json?.data?.message,
    };
  });

  // Force-logout increments sessionVersion — refresh employee cookie for later tests
  {
    const { res, json } = await req('POST', '/api/v1/auth/login', {
      body: { cin: '12345678', password: 'Employee@123' },
    });
    const cookie = res.headers.get('set-cookie') ?? '';
    if (cookie && json?.success === true) {
      ctx.employeeCookie = cookie.split(';')[0];
    }
  }

  section('7. Audit Log — GET /api/v1/users/:id/audit');

  await test('Returns paginated audit log with { data[], meta } shape', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID available' };
    const { json, status } = await req('GET', `/api/v1/users/${ctx.employeeId}/audit`, {
      cookie: ctx.adminCookie,
    });
    const valid = status === 200 && Array.isArray(json?.data) && typeof json?.meta?.total === 'number';
    return { pass: valid, detail: `total=${json?.meta?.total}` };
  });

  await test('Non-existent user audit log → 404', async () => {
    const { status } = await req('GET', '/api/v1/users/00000000-0000-0000-0000-000000000000/audit', {
      cookie: ctx.adminCookie,
    });
    return { pass: status === 404 };
  });
}
