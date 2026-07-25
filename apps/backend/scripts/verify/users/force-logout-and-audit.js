/** force-logout-and-audit.js — PATCH /users/:id/force-logout + GET /users/:id/audit. */

import prisma from '../../../src/lib/storage/prisma.js';
import { createThrowawayUser, deleteThrowawayUser } from '../testAccounts.js';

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
    // A disposable target, not the real shared Employee test account — this
    // endpoint only bumps sessionVersion on whatever row it's given, so it
    // doesn't need a real logged-in session behind it, and using a throwaway
    // one here means this test can never kick a real manual-testing session
    // (logged in as the real Employee account) out mid-suite.
    const candidate = await createThrowawayUser(prisma, { role: ['EMPLOYEE'] });
    const { json, status } = await req('PATCH', `/api/v1/users/${candidate.id}/force-logout`, {
      cookie: ctx.adminCookie,
    });
    await deleteThrowawayUser(prisma, candidate.id);
    return {
      pass: status === 200 && typeof json?.data?.message === 'string',
      detail: json?.data?.message,
    };
  });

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
