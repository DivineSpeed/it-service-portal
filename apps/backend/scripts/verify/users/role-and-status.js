/** role-and-status.js — PATCH /users/:id/role and /status. */

export async function runRoleAndStatusTests(h, ctx) {
  const { test, section, req } = h;

  section('4. Change Role — PATCH /api/v1/users/:id/role');

  // Role-change is now gated to dual-role holders only (8I) — admin.it (a
  // regular IT admin) can no longer perform it. Log in as it.dick (a real
  // dual-role Head of IT) for the tests that need to actually succeed.
  let dualRoleCookie = null;
  {
    const { res, json } = await req('POST', '/api/v1/auth/login', {
      body: { cin: '15000002', password: 'ItDick@123' },
    });
    const cookie = res.headers.get('set-cookie') ?? '';
    if (cookie && json?.success === true) {
      dualRoleCookie = cookie.split(';')[0];
    }
  }

  await test('Regular (non-dual-role) IT admin cannot change roles → 403', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID available' };
    const { status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/role`, {
      cookie: ctx.adminCookie,
      body: { role: ['MANAGER'] },
    });
    return { pass: status === 403, detail: `Got ${status}` };
  });

  await test('Invalid role value → 400', async () => {
    if (!ctx.employeeId || !dualRoleCookie) return { pass: false, detail: 'Missing prerequisites' };
    const { status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/role`, {
      cookie: dualRoleCookie,
      body: { role: ['SUPER_ADMIN'] },
    });
    return { pass: status === 400 };
  });

  await test('Empty role array → 400', async () => {
    if (!ctx.employeeId || !dualRoleCookie) return { pass: false, detail: 'Missing prerequisites' };
    const { status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/role`, {
      cookie: dualRoleCookie,
      body: { role: [] },
    });
    return { pass: status === 400 };
  });

  await test('EMPLOYEE → MANAGER role change → 200 + updated role', async () => {
    if (!ctx.employeeId || !dualRoleCookie) return { pass: false, detail: 'Missing prerequisites' };
    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/role`, {
      cookie: dualRoleCookie,
      body: { role: ['MANAGER'] },
    });
    const role = json?.data?.user?.role;
    return {
      pass: status === 200 && Array.isArray(role) && role.includes('MANAGER'),
      detail: `role=${JSON.stringify(role)}`,
    };
  });

  await test('Restore MANAGER → EMPLOYEE (cleanup)', async () => {
    if (!ctx.employeeId || !dualRoleCookie) return { pass: false, detail: 'Missing prerequisites' };
    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/role`, {
      cookie: dualRoleCookie,
      body: { role: ['EMPLOYEE'] },
    });
    const role = json?.data?.user?.role;
    return {
      pass: status === 200 && Array.isArray(role) && role.includes('EMPLOYEE'),
      detail: `role=${JSON.stringify(role)}`,
    };
  });

  section('5. Change Status — PATCH /api/v1/users/:id/status');

  await test('Self-deactivation → 400 (cannot deactivate your own account)', async () => {
    if (!ctx.adminId) return { pass: false, detail: 'No admin ID available' };
    const { status, json } = await req('PATCH', `/api/v1/users/${ctx.adminId}/status`, {
      cookie: ctx.adminCookie,
      body: { isActive: false },
    });
    return { pass: status === 400, detail: `Got ${status}: ${json?.error?.message}` };
  });

  await test('Deactivate employee → 200 + isActive: false', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID available' };
    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/status`, {
      cookie: ctx.adminCookie,
      body: { isActive: false },
    });
    return {
      pass: status === 200 && json?.data?.user?.isActive === false,
      detail: `isActive=${json?.data?.user?.isActive}`,
    };
  });

  await test('Reactivate employee → 200 + isActive: true (cleanup)', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID available' };
    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/status`, {
      cookie: ctx.adminCookie,
      body: { isActive: true },
    });
    return {
      pass: status === 200 && json?.data?.user?.isActive === true,
      detail: `isActive=${json?.data?.user?.isActive}`,
    };
  });
}
