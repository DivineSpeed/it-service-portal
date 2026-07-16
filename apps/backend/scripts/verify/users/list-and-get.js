/** list-and-get.js — GET /users list (pagination/search/filters) + GET /users/:id. */

export async function runListAndGetTests(h, ctx) {
  const { test, section, req } = h;

  section('2. List Users — GET /api/v1/users');

  await test('Response has { data[], meta: { total, page, limit, totalPages } } shape', async () => {
    const { json } = await req('GET', '/api/v1/users', { cookie: ctx.adminCookie });
    const valid =
      Array.isArray(json?.data) &&
      typeof json?.meta?.total      === 'number' &&
      typeof json?.meta?.page       === 'number' &&
      typeof json?.meta?.limit      === 'number' &&
      typeof json?.meta?.totalPages === 'number';
    return { pass: valid, detail: JSON.stringify({ data: json?.data?.length, meta: json?.meta }) };
  });

  await test('Default pagination: page=1, limit=20', async () => {
    const { json } = await req('GET', '/api/v1/users', { cookie: ctx.adminCookie });
    return {
      pass: json?.meta?.page === 1 && json?.meta?.limit === 20,
      detail: `page=${json?.meta?.page} limit=${json?.meta?.limit}`,
    };
  });

  await test('Each user has required profile fields', async () => {
    const { json } = await req('GET', '/api/v1/users', { cookie: ctx.adminCookie });
    const user = json?.data?.[0];
    const valid = !!user?.id && !!user?.fullName && !!user?.email && !!user?.role;
    return { pass: valid, detail: JSON.stringify(user) };
  });

  await test('?search=ahmed filters results (name match)', async () => {
    const { json, status } = await req('GET', '/api/v1/users?search=ahmed', { cookie: ctx.adminCookie });
    const users = json?.data ?? [];
    const allMatch = users.length > 0 &&
      users.every((u) => u.fullName.toLowerCase().includes('ahmed') ||
                         u.email.toLowerCase().includes('ahmed'));
    return { pass: status === 200 && allMatch, detail: `found ${users.length} users` };
  });

  await test('?role=EMPLOYEE returns only employees', async () => {
    const { json, status } = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: ctx.adminCookie });
    const users = json?.data ?? [];
    const allEmployees = users.length > 0 && users.every((u) => u.role.includes('EMPLOYEE'));
    return { pass: status === 200 && allEmployees, detail: `roles: ${users.map((u) => u.role).join(', ')}` };
  });

  await test('?page=1&limit=1 returns exactly 1 user', async () => {
    const { json, status } = await req('GET', '/api/v1/users?page=1&limit=1', { cookie: ctx.adminCookie });
    return {
      pass: status === 200 && json?.data?.length === 1 && json?.meta?.totalPages >= 1,
      detail: `data.length=${json?.data?.length} totalPages=${json?.meta?.totalPages}`,
    };
  });

  await test('?role=INVALID → 400', async () => {
    const { status } = await req('GET', '/api/v1/users?role=INVALID', { cookie: ctx.adminCookie });
    return { pass: status === 400 };
  });

  section('3. Get Single User — GET /api/v1/users/:id');

  // Grab the employee's ID from the list for use in mutation tests
  {
    const { json } = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: ctx.adminCookie });
    ctx.employeeId = json?.data?.[0]?.id ?? null;
    console.log(`  → Using employee ID for mutation tests: ${ctx.employeeId}`);
  }

  await test('Valid ID → 200 + user object', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID available' };
    const { json, status } = await req('GET', `/api/v1/users/${ctx.employeeId}`, { cookie: ctx.adminCookie });
    return {
      pass: status === 200 && !!json?.data?.user?.id,
      detail: JSON.stringify(json?.data?.user),
    };
  });

  await test('Non-existent ID → 404', async () => {
    const fakeId = '00000000-0000-0000-0000-000000000000';
    const { status } = await req('GET', `/api/v1/users/${fakeId}`, { cookie: ctx.adminCookie });
    return { pass: status === 404 };
  });

  await test('Invalid UUID in /users/:id → 400', async () => {
    const { status } = await req('GET', '/api/v1/users/not-a-uuid', { cookie: ctx.adminCookie });
    return { pass: status === 400, detail: `Got ${status}` };
  });
}
