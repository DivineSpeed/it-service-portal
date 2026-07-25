/** role-and-status.js — PATCH /users/:id/role and /status. */

import prisma from '../../../src/lib/storage/prisma.js';
import { createThrowawayUser, deleteThrowawayUser } from '../testAccounts.js';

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

  await test('MANAGER role survives a fresh LDAP login — bootstrap-only sync (N11a)', async () => {
    if (!ctx.employeeId) return { pass: false, detail: 'No employee ID available' };
    // A fresh login re-runs the LDAP upsert — role/managerId only ever seed
    // the DB row on first creation (upsertFromLdap's createOnlyFields), never
    // again on update, so this app-granted MANAGER role must survive
    // unchanged (not reverted to EMPLOYEE, not unioned with anything else).
    const { json } = await req('POST', '/api/v1/auth/login', {
      body: { cin: '12345678', password: 'Employee@123' },
    });
    const role = json?.data?.user?.role;
    return {
      pass: json?.success === true && Array.isArray(role) && role.length === 1 && role[0] === 'MANAGER',
      detail: `role after relogin=${JSON.stringify(role)}`,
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

  // A disposable target, not the real shared Employee test account — a live
  // manual-testing session logged in as Employee would get rejected the
  // instant this deactivates that account, even though it's reactivated
  // moments later. Nothing here needs the target to actually log in.
  const statusCandidate = await createThrowawayUser(prisma, { role: ['EMPLOYEE'] });

  await test('Deactivate target → 200 + isActive: false', async () => {
    const { json, status } = await req('PATCH', `/api/v1/users/${statusCandidate.id}/status`, {
      cookie: ctx.adminCookie,
      body: { isActive: false },
    });
    return {
      pass: status === 200 && json?.data?.user?.isActive === false,
      detail: `isActive=${json?.data?.user?.isActive}`,
    };
  });

  await test('Reactivate target → 200 + isActive: true', async () => {
    const { json, status } = await req('PATCH', `/api/v1/users/${statusCandidate.id}/status`, {
      cookie: ctx.adminCookie,
      body: { isActive: true },
    });
    return {
      pass: status === 200 && json?.data?.user?.isActive === true,
      detail: `isActive=${json?.data?.user?.isActive}`,
    };
  });

  await test('Cleanup: delete the disposable target', async () => {
    await deleteThrowawayUser(prisma, statusCandidate.id);
    return { pass: true };
  });
}
