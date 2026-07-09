/**
 * IT Portal — User Management API Test Suite
 * Run: node --env-file=.env scripts/verify-users.js
 * Requires the backend server to be running on port 3000.
 *
 * This file covers Sprint 1, Module 3 — User Management.
 * Auth module tests live in verify-api.js.
 *
 * Test accounts (from infra/ldap/seed.ldif):
 *   IT Admin  — CIN: 11223344  password: ITAdmin@123
 *   Employee  — CIN: 12345678  password: Employee@123
 */

const BASE = 'http://localhost:3000';

// ─── Shared state ─────────────────────────────────────────────────────────────
let adminCookie   = null;
let employeeCookie = null;
let adminId       = null;   // IT admin's own user ID (for self-deactivation guard)
let employeeId    = null;   // Employee's user ID (target for mutations)
let passCount     = 0;
let failCount     = 0;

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

// ─── Bootstrap ────────────────────────────────────────────────────────────────

console.log('\n╔══════════════════════════════════════════╗');
console.log('║  User Management — API Test Suite        ║');
console.log('╚══════════════════════════════════════════╝');
console.log('\n── Bootstrap: logging in as IT Admin and Employee');

// Login as IT Administrator
{
  const { res, json } = await req('POST', '/api/v1/auth/login', {
    body: { cin: '11223344', password: 'ITAdmin@123' },
  });
  const cookie = res.headers.get('set-cookie') ?? '';
  adminCookie = cookie.split(';')[0];

  if (!adminCookie || json?.success !== true) {
    console.error('  ✗ IT Admin login failed — aborting test run.');
    console.error('    Make sure the server is running and LDAP is seeded.');
    process.exit(1);
  }
  console.log('  ✓ Logged in as IT Admin');
}

// Get the admin's own user ID from /me
{
  const { json } = await req('GET', '/api/v1/auth/me', { cookie: adminCookie });
  adminId = json?.data?.user?.id ?? null;
  console.log(`  ✓ Admin user ID: ${adminId}`);
}

// Login as Employee (for role guard tests)
{
  // Pre-check: if the employee was deactivated by a previous crashed run, reactivate them first
  const listRes = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: adminCookie });
  const emp = listRes.json?.data?.[0];
  if (emp && emp.isActive === false) {
    await req('PATCH', `/api/v1/users/${emp.id}/status`, {
      cookie: adminCookie, body: { isActive: true },
    });
    console.log('  ⚠  Employee was deactivated from a previous run — reactivated.');
  }

  const { res, json } = await req('POST', '/api/v1/auth/login', {
    body: { cin: '12345678', password: 'Employee@123' },
  });
  const cookie = res.headers.get('set-cookie') ?? '';
  employeeCookie = cookie.split(';')[0];

  if (!employeeCookie || json?.success !== true) {
    console.error('  ✗ Employee login failed — aborting.');
    process.exit(1);
  }
  console.log('  ✓ Logged in as Employee');
}

// ─── Section 1 — Authorization Guards ────────────────────────────────────────
section('1. Authorization Guards');

await test('GET /users without cookie → 401', async () => {
  const { status } = await req('GET', '/api/v1/users');
  return { pass: status === 401 };
});

await test('GET /users with Employee cookie → 403 (insufficient role)', async () => {
  const { status } = await req('GET', '/api/v1/users', { cookie: employeeCookie });
  return { pass: status === 403, detail: `Got ${status}` };
});

await test('GET /users with Admin cookie → 200', async () => {
  const { status } = await req('GET', '/api/v1/users', { cookie: adminCookie });
  return { pass: status === 200, detail: `Got ${status}` };
});

// ─── Section 2 — List Users ───────────────────────────────────────────────────
section('2. List Users — GET /api/v1/users');

await test('Response has { data[], meta: { total, page, limit, totalPages } } shape', async () => {
  const { json } = await req('GET', '/api/v1/users', { cookie: adminCookie });
  const valid =
    Array.isArray(json?.data) &&
    typeof json?.meta?.total      === 'number' &&
    typeof json?.meta?.page       === 'number' &&
    typeof json?.meta?.limit      === 'number' &&
    typeof json?.meta?.totalPages === 'number';
  return { pass: valid, detail: JSON.stringify({ data: json?.data?.length, meta: json?.meta }) };
});

await test('Default pagination: page=1, limit=20', async () => {
  const { json } = await req('GET', '/api/v1/users', { cookie: adminCookie });
  return {
    pass: json?.meta?.page === 1 && json?.meta?.limit === 20,
    detail: `page=${json?.meta?.page} limit=${json?.meta?.limit}`,
  };
});

await test('Each user has required profile fields', async () => {
  const { json } = await req('GET', '/api/v1/users', { cookie: adminCookie });
  const user = json?.data?.[0];
  const valid = !!user?.id && !!user?.fullName && !!user?.email && !!user?.role;
  return { pass: valid, detail: JSON.stringify(user) };
});

await test('?search=ahmed filters results (name match)', async () => {
  const { json, status } = await req('GET', '/api/v1/users?search=ahmed', { cookie: adminCookie });
  const users = json?.data ?? [];
  const allMatch = users.length > 0 &&
    users.every((u) => u.fullName.toLowerCase().includes('ahmed') ||
                       u.email.toLowerCase().includes('ahmed'));
  return { pass: status === 200 && allMatch, detail: `found ${users.length} users` };
});

await test('?role=EMPLOYEE returns only employees', async () => {
  const { json, status } = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: adminCookie });
  const users = json?.data ?? [];
  const allEmployees = users.length > 0 && users.every((u) => u.role === 'EMPLOYEE');
  return { pass: status === 200 && allEmployees, detail: `roles: ${users.map((u) => u.role).join(', ')}` };
});

await test('?page=1&limit=1 returns exactly 1 user', async () => {
  const { json, status } = await req('GET', '/api/v1/users?page=1&limit=1', { cookie: adminCookie });
  return {
    pass: status === 200 && json?.data?.length === 1 && json?.meta?.totalPages >= 1,
    detail: `data.length=${json?.data?.length} totalPages=${json?.meta?.totalPages}`,
  };
});

await test('?role=INVALID → 400', async () => {
  const { status } = await req('GET', '/api/v1/users?role=INVALID', { cookie: adminCookie });
  return { pass: status === 400 };
});

// ─── Section 3 — Get Single User ─────────────────────────────────────────────
section('3. Get Single User — GET /api/v1/users/:id');

// Grab the employee's ID from the list for use in mutation tests
{
  const { json } = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: adminCookie });
  employeeId = json?.data?.[0]?.id ?? null;
  console.log(`  → Using employee ID for mutation tests: ${employeeId}`);
}

await test('Valid ID → 200 + user object', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID available' };
  const { json, status } = await req('GET', `/api/v1/users/${employeeId}`, { cookie: adminCookie });
  return {
    pass: status === 200 && !!json?.data?.user?.id,
    detail: JSON.stringify(json?.data?.user),
  };
});

await test('Non-existent ID → 404', async () => {
  const fakeId = '00000000-0000-0000-0000-000000000000';
  const { status } = await req('GET', `/api/v1/users/${fakeId}`, { cookie: adminCookie });
  return { pass: status === 404 };
});

// ─── Section 4 — Change Role ──────────────────────────────────────────────────
section('4. Change Role — PATCH /api/v1/users/:id/role');

await test('Invalid role value → 400', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID available' };
  const { status } = await req('PATCH', `/api/v1/users/${employeeId}/role`, {
    cookie: adminCookie,
    body: { role: 'SUPER_ADMIN' },
  });
  return { pass: status === 400 };
});

await test('EMPLOYEE → MANAGER role change → 200 + updated role', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID available' };
  const { json, status } = await req('PATCH', `/api/v1/users/${employeeId}/role`, {
    cookie: adminCookie,
    body: { role: 'MANAGER' },
  });
  return {
    pass: status === 200 && json?.data?.user?.role === 'MANAGER',
    detail: `role=${json?.data?.user?.role}`,
  };
});

await test('Restore MANAGER → EMPLOYEE (cleanup)', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID available' };
  const { json, status } = await req('PATCH', `/api/v1/users/${employeeId}/role`, {
    cookie: adminCookie,
    body: { role: 'EMPLOYEE' },
  });
  return {
    pass: status === 200 && json?.data?.user?.role === 'EMPLOYEE',
    detail: `role=${json?.data?.user?.role}`,
  };
});

// ─── Section 5 — Change Status ────────────────────────────────────────────────
section('5. Change Status — PATCH /api/v1/users/:id/status');

await test('Self-deactivation → 400 (cannot deactivate your own account)', async () => {
  if (!adminId) return { pass: false, detail: 'No admin ID available' };
  const { status, json } = await req('PATCH', `/api/v1/users/${adminId}/status`, {
    cookie: adminCookie,
    body: { isActive: false },
  });
  return { pass: status === 400, detail: `Got ${status}: ${json?.error?.message}` };
});

await test('Deactivate employee → 200 + isActive: false', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID available' };
  const { json, status } = await req('PATCH', `/api/v1/users/${employeeId}/status`, {
    cookie: adminCookie,
    body: { isActive: false },
  });
  return {
    pass: status === 200 && json?.data?.user?.isActive === false,
    detail: `isActive=${json?.data?.user?.isActive}`,
  };
});

await test('Reactivate employee → 200 + isActive: true (cleanup)', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID available' };
  const { json, status } = await req('PATCH', `/api/v1/users/${employeeId}/status`, {
    cookie: adminCookie,
    body: { isActive: true },
  });
  return {
    pass: status === 200 && json?.data?.user?.isActive === true,
    detail: `isActive=${json?.data?.user?.isActive}`,
  };
});

// ─── Section 6 — Force Logout ─────────────────────────────────────────────────
section('6. Force Logout — PATCH /api/v1/users/:id/force-logout');

await test('Self force-logout → 400', async () => {
  const { status, json } = await req('PATCH', `/api/v1/users/${adminId}/force-logout`, {
    cookie: adminCookie,
  });
  return { pass: status === 400, detail: json?.error?.message };
});

await test('Force logout employee → 200 + message', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID available' };
  const { json, status } = await req('PATCH', `/api/v1/users/${employeeId}/force-logout`, {
    cookie: adminCookie,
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
    employeeCookie = cookie.split(';')[0];
  }
}

// ─── Section 7 — Audit Log ────────────────────────────────────────────────────
section('7. Audit Log — GET /api/v1/users/:id/audit');

await test('Returns paginated audit log with { data[], meta } shape', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID available' };
  const { json, status } = await req('GET', `/api/v1/users/${employeeId}/audit`, {
    cookie: adminCookie,
  });
  const valid = status === 200 && Array.isArray(json?.data) && typeof json?.meta?.total === 'number';
  return { pass: valid, detail: `total=${json?.meta?.total}` };
});

await test('Non-existent user audit log → 404', async () => {
  const { status } = await req('GET', '/api/v1/users/00000000-0000-0000-0000-000000000000/audit', {
    cookie: adminCookie,
  });
  return { pass: status === 404 };
});

// ─── Section 8 — Soft Delete + Restore ───────────────────────────────────────
section('8. Soft Delete + Restore');

// We use the employee account (always known via section 3) so this test
// is idempotent across runs — the employee is deleted and immediately restored.

await test('Self delete → 400', async () => {
  const { status, json } = await req('DELETE', `/api/v1/users/${adminId}`, { cookie: adminCookie });
  return { pass: status === 400, detail: json?.error?.message };
});

await test('Soft delete employee → 200 + deletedAt set', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID' };
  const { json, status } = await req('DELETE', `/api/v1/users/${employeeId}`, { cookie: adminCookie });
  return {
    pass: status === 200 && json?.data?.user?.deletedAt !== null,
    detail: `deletedAt=${json?.data?.user?.deletedAt}`,
  };
});


await test('Deleted employee disappears from list', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID' };
  const { json } = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: adminCookie });
  const ids = (json?.data ?? []).map((u) => u.id);
  return { pass: !ids.includes(employeeId), detail: `still in list: ${ids.includes(employeeId)}` };
});

await test('Double-delete → 409', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID' };
  const { status } = await req('DELETE', `/api/v1/users/${employeeId}`, { cookie: adminCookie });
  return { pass: status === 409 };
});

await test('Restore employee → 200 + deletedAt cleared (cleanup)', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID' };
  const { json, status } = await req('PATCH', `/api/v1/users/${employeeId}/restore`, { cookie: adminCookie });
  return {
    pass: status === 200 && json?.data?.user?.deletedAt === null,
    detail: `deletedAt=${json?.data?.user?.deletedAt}`,
  };
});

await test('Double-restore → 409', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID' };
  const { status } = await req('PATCH', `/api/v1/users/${employeeId}/restore`, { cookie: adminCookie });
  return { pass: status === 409 };
});

await test('Restored employee reappears in list', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID' };
  const { json } = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: adminCookie });
  const ids = (json?.data ?? []).map((u) => u.id);
  return { pass: ids.includes(employeeId), detail: `in list: ${ids.includes(employeeId)}` };
});

// ─── Section 9 — Stats, Departments, Sort & Filters ──────────────────────────
section('9. Stats, Departments, Sort & Filters');

await test('GET /stats with Admin cookie → 200 + users aggregate shape', async () => {
  const { json, status } = await req('GET', '/api/v1/stats', { cookie: adminCookie });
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
  const { json, status } = await req('GET', '/api/v1/users?hasManager=false', { cookie: adminCookie });
  const users = json?.data ?? [];
  const allNoManager = users.length > 0 && users.every((u) => u.managerId == null);
  return { pass: status === 200 && allNoManager, detail: `count=${users.length}` };
});

await test('?hasManager=true returns only users with managerId', async () => {
  const { json, status } = await req('GET', '/api/v1/users?hasManager=true', { cookie: adminCookie });
  const users = json?.data ?? [];
  const allHaveManager = users.length > 0 && users.every((u) => u.managerId != null);
  return { pass: status === 200 && allHaveManager, detail: `count=${users.length}` };
});

await test('GET /stats with Employee cookie → 403', async () => {
  const { status } = await req('GET', '/api/v1/stats', { cookie: employeeCookie });
  return { pass: status === 403, detail: `Got ${status}` };
});

await test('GET /users/departments → 200 + departments array', async () => {
  const { json, status } = await req('GET', '/api/v1/users/departments', { cookie: adminCookie });
  const depts = json?.data?.departments;
  return {
    pass: status === 200 && Array.isArray(depts) && depts.length > 0,
    detail: `departments=${JSON.stringify(depts)}`,
  };
});

await test('?sortBy=department&sortOrder=desc → 200', async () => {
  const { status, json } = await req(
    'GET', '/api/v1/users?sortBy=department&sortOrder=desc&limit=5', { cookie: adminCookie },
  );
  return { pass: status === 200 && Array.isArray(json?.data), detail: `Got ${status}` };
});

await test('?isActive=true returns only active users', async () => {
  const { json, status } = await req('GET', '/api/v1/users?isActive=true', { cookie: adminCookie });
  const users = json?.data ?? [];
  const allActive = users.length > 0 && users.every((u) => u.isActive === true);
  return { pass: status === 200 && allActive, detail: `count=${users.length}` };
});

await test('?department=Information Technology filters by dept', async () => {
  const dept = 'Information Technology';
  const { json, status } = await req(
    'GET', `/api/v1/users?department=${encodeURIComponent(dept)}`, { cookie: adminCookie },
  );
  const users = json?.data ?? [];
  const allMatch = users.length > 0 && users.every((u) => u.department === dept);
  return { pass: status === 200 && allMatch, detail: `found ${users.length} users` };
});

await test('Invalid UUID in /users/:id → 400', async () => {
  const { status } = await req('GET', '/api/v1/users/not-a-uuid', { cookie: adminCookie });
  return { pass: status === 400, detail: `Got ${status}` };
});

// ─── Section 10 — Manager Reassignment ───────────────────────────────────────
section('10. Manager Reassignment — PATCH /api/v1/users/:id/manager');

await test('Invalid managerId (not a UUID) → 400', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID' };
  const { status } = await req('PATCH', `/api/v1/users/${employeeId}/manager`, {
    cookie: adminCookie,
    body: { managerId: 'not-a-uuid' },
  });
  return { pass: status === 400 };
});

await test('Remove manager (managerId: null) → 200', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID' };
  const { json, status } = await req('PATCH', `/api/v1/users/${employeeId}/manager`, {
    cookie: adminCookie,
    body: { managerId: null },
  });
  return { pass: status === 200, detail: `managerId=${json?.data?.user?.managerId}` };
});

await test('Assign valid manager → 200 + managerId set', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID' };

  const { json: listJson } = await req('GET', '/api/v1/users?role=MANAGER&limit=1', { cookie: adminCookie });
  const managerId = listJson?.data?.[0]?.id;
  if (!managerId) return { pass: false, detail: 'No manager user in seed data' };

  const { json, status } = await req('PATCH', `/api/v1/users/${employeeId}/manager`, {
    cookie: adminCookie,
    body: { managerId },
  });
  return {
    pass: status === 200 && json?.data?.user?.managerId === managerId,
    detail: `managerId=${json?.data?.user?.managerId}`,
  };
});

await test('Assign non-manager user as manager → 400', async () => {
  if (!employeeId) return { pass: false, detail: 'No employee ID' };
  const { json, status } = await req('PATCH', `/api/v1/users/${employeeId}/manager`, {
    cookie: adminCookie,
    body: { managerId: employeeId },
  });
  return {
    pass: status === 400 && json?.error?.code === 'INVALID_MANAGER_ROLE',
    detail: `Got ${status}, code=${json?.error?.code ?? 'missing'}`,
  };
});

// ─── Summary ──────────────────────────────────────────────────────────────────
const total = passCount + failCount;
console.log('\n╔══════════════════════════════════════════╗');
console.log(`║  ${passCount}/${total} passed  (${failCount} failed)`.padEnd(44) + '║');
console.log('╚══════════════════════════════════════════╝\n');

if (failCount > 0) process.exit(1);
