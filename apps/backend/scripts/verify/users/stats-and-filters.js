/** stats-and-filters.js — GET /stats, /users/departments, and list-filter combinations. */

export async function runStatsAndFiltersTests(h, ctx) {
  const { test, section, req } = h;

  section('9. Stats, Departments, Sort & Filters');

  await test('GET /stats with Admin cookie → 200 + users aggregate shape', async () => {
    const { json, status } = await req('GET', '/api/v1/stats', { cookie: ctx.adminCookie });
    const u = json?.data?.users;
    const valid = status === 200
      && typeof u?.total         === 'number'
      && typeof u?.active        === 'number'
      && typeof u?.inactive      === 'number'
      && typeof u?.addedThisWeek === 'number'
      && typeof u?.withoutManager === 'number'
      && typeof u?.byRole        === 'object'
      && Array.isArray(u?.byDepartment);
    return { pass: valid, detail: valid ? '' : JSON.stringify(json?.data) };
  });

  await test('?hasManager=false returns only users without managerId', async () => {
    const { json, status } = await req('GET', '/api/v1/users?hasManager=false', { cookie: ctx.adminCookie });
    const users = json?.data ?? [];
    const allNoManager = users.length > 0 && users.every((u) => u.managerId == null);
    return { pass: status === 200 && allNoManager, detail: `count=${users.length}` };
  });

  await test('?hasManager=true returns only users with managerId', async () => {
    const { json, status } = await req('GET', '/api/v1/users?hasManager=true', { cookie: ctx.adminCookie });
    const users = json?.data ?? [];
    const allHaveManager = users.length > 0 && users.every((u) => u.managerId != null);
    return { pass: status === 200 && allHaveManager, detail: `count=${users.length}` };
  });

  await test('GET /stats with Employee cookie → 403', async () => {
    const { status } = await req('GET', '/api/v1/stats', { cookie: ctx.employeeCookie });
    return { pass: status === 403, detail: `Got ${status}` };
  });

  await test('GET /stats rejects an inverted submittedFrom/submittedTo range', async () => {
    const { status } = await req(
      'GET',
      '/api/v1/stats?submittedFrom=2026-06-01&submittedTo=2026-01-01',
      { cookie: ctx.adminCookie },
    );
    return { pass: status === 400, detail: `Got ${status}` };
  });

  await test('GET /users/departments → 200 + departments array', async () => {
    const { json, status } = await req('GET', '/api/v1/users/departments', { cookie: ctx.adminCookie });
    const depts = json?.data?.departments;
    return {
      pass: status === 200 && Array.isArray(depts) && depts.length > 0,
      detail: `departments=${JSON.stringify(depts)}`,
    };
  });

  await test('?sortBy=department&sortOrder=desc → 200', async () => {
    const { status, json } = await req(
      'GET', '/api/v1/users?sortBy=department&sortOrder=desc&limit=5', { cookie: ctx.adminCookie },
    );
    return { pass: status === 200 && Array.isArray(json?.data), detail: `Got ${status}` };
  });

  await test('?isActive=true returns only active users', async () => {
    const { json, status } = await req('GET', '/api/v1/users?isActive=true', { cookie: ctx.adminCookie });
    const users = json?.data ?? [];
    const allActive = users.length > 0 && users.every((u) => u.isActive === true);
    return { pass: status === 200 && allActive, detail: `count=${users.length}` };
  });

  await test('?department=Technologies de l\'Information filters by dept', async () => {
    // French since K1 (ldap:sweep) — department values now come from the
    // translated LDAP seed, not the old hardcoded English DB defaults.
    const dept = 'Technologies de l\'Information';
    const { json, status } = await req(
      'GET', `/api/v1/users?department=${encodeURIComponent(dept)}`, { cookie: ctx.adminCookie },
    );
    const users = json?.data ?? [];
    const allMatch = users.length > 0 && users.every((u) => u.department === dept);
    return { pass: status === 200 && allMatch, detail: `found ${users.length} users` };
  });
}
