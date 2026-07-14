/** role-and-status.js — PATCH /users/:id/role and /status. */

export async function runRoleAndStatusTests(h, ctx) {
  const { test, section, req } = h;

  section('4. Change Role — PATCH /api/v1/users/:id/role');

  await test('Invalid role value → 400', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID available' };
    const { status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/role`, {
      cookie: ctx.adminCookie,
      body: { role: 'SUPER_ADMIN' },
    });
    return { pass: status === 400 };
  });

  await test('EMPLOYEE → MANAGER role change → 200 + updated role', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID available' };
    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/role`, {
      cookie: ctx.adminCookie,
      body: { role: 'MANAGER' },
    });
    return {
      pass: status === 200 && json?.data?.user?.role === 'MANAGER',
      detail: `role=${json?.data?.user?.role}`,
    };
  });

  await test('Restore MANAGER → EMPLOYEE (cleanup)', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID available' };
    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/role`, {
      cookie: ctx.adminCookie,
      body: { role: 'EMPLOYEE' },
    });
    return {
      pass: status === 200 && json?.data?.user?.role === 'EMPLOYEE',
      detail: `role=${json?.data?.user?.role}`,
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
