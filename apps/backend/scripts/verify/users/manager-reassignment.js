/** manager-reassignment.js — PATCH /users/:id/manager. */

export async function runManagerReassignmentTests(h, ctx) {
  const { test, section, req } = h;

  section('10. Manager Reassignment — PATCH /api/v1/users/:id/manager');

  // Snapshot now — this section reassigns the employee's manager twice below
  // and must put the real seeded one back rather than leaving it on whichever
  // MANAGER-role account the list query happened to return first.
  let originalManagerId = null;
  if (ctx.employeeId) {
    const { json } = await req('GET', `/api/v1/users/${ctx.employeeId}`, { cookie: ctx.adminCookie });
    originalManagerId = json?.data?.user?.managerId ?? null;
  }

  await test('Invalid managerId (not a UUID) → 400', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };
    const { status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/manager`, {
      cookie: ctx.adminCookie,
      body: { managerId: 'not-a-uuid' },
    });
    return { pass: status === 400 };
  });

  await test('Remove manager (managerId: null) → 200', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };
    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/manager`, {
      cookie: ctx.adminCookie,
      body: { managerId: null },
    });
    return { pass: status === 200, detail: `managerId=${json?.data?.user?.managerId}` };
  });

  await test('Assign valid manager → 200 + managerId set', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };

    const { json: listJson } = await req('GET', '/api/v1/users?role=MANAGER&limit=1', { cookie: ctx.adminCookie });
    const managerId = listJson?.data?.[0]?.id;
    if (!managerId) return { pass: false, detail: 'No manager user in seed data' };

    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/manager`, {
      cookie: ctx.adminCookie,
      body: { managerId },
    });
    return {
      pass: status === 200 && json?.data?.user?.managerId === managerId,
      detail: `managerId=${json?.data?.user?.managerId}`,
    };
  });

  await test('Assign non-manager user as manager → 400', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };
    const { json, status } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/manager`, {
      cookie: ctx.adminCookie,
      body: { managerId: ctx.employeeId },
    });
    return {
      pass: status === 400 && json?.error?.code === 'INVALID_MANAGER_ROLE',
      detail: `Got ${status}, code=${json?.error?.code ?? 'missing'}`,
    };
  });

  await test('Restore original manager (cleanup)', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID' };
    const { status, json } = await req('PATCH', `/api/v1/users/${ctx.employeeId}/manager`, {
      cookie: ctx.adminCookie,
      body: { managerId: originalManagerId },
    });
    return {
      pass: status === 200 && (json?.data?.user?.managerId ?? null) === originalManagerId,
      detail: `restored managerId=${json?.data?.user?.managerId}, expected ${originalManagerId}`,
    };
  });
}
