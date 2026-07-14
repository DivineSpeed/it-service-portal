/** soft-delete.js — DELETE /users/:id (soft) + PATCH /users/:id/restore. */

export async function runSoftDeleteTests(h, ctx) {
  const { test, section, req } = h;

  section('8. Soft Delete + Restore');

  // We use the employee account (always known via list-and-get.js) so this
  // test is idempotent across runs — the employee is deleted and immediately restored.

  await test('Self delete → 400', async () => {
    const { status, json } = await req('DELETE', `/api/v1/users/${ctx.adminId}`, { cookie: ctx.adminCookie });
    return { pass: status === 400, detail: json?.error?.message };
  });

  await test('Soft delete employee → 200 + deletedAt set', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };
    const { json, status } = await req('DELETE', `/api/v1/users/${ctx.employeeId}`, { cookie: ctx.adminCookie });
    return {
      pass: status === 200 && json?.data?.user?.deletedAt !== null,
      detail: `deletedAt=${json?.data?.user?.deletedAt}`,
    };
  });

  await test('Deleted employee disappears from list', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };
    const { json } = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: ctx.adminCookie });
    const ids = (json?.data ?? []).map((u) => u.id);
    return { pass: !ids.includes(ctx.employeeId), detail: `still in list: ${ids.includes(ctx.employeeId)}` };
  });

  await test('Double-delete → 409', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };
    const { status } = await req('DELETE', `/api/v1/users/${ctx.employeeId}`, { cookie: ctx.adminCookie });
    return { pass: status === 409 };
  });

  await test('Restore employee → 200 + deletedAt cleared (cleanup)', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };
    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/restore`, { cookie: ctx.adminCookie });
    return {
      pass: status === 200 && json?.data?.user?.deletedAt === null,
      detail: `deletedAt=${json?.data?.user?.deletedAt}`,
    };
  });

  await test('Double-restore → 409', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };
    const { status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/restore`, { cookie: ctx.adminCookie });
    return { pass: status === 409 };
  });

  await test('Restored employee reappears in list', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };
    const { json } = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: ctx.adminCookie });
    const ids = (json?.data ?? []).map((u) => u.id);
    return { pass: ids.includes(ctx.employeeId), detail: `in list: ${ids.includes(ctx.employeeId)}` };
  });
}
