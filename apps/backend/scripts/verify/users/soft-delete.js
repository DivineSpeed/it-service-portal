/** soft-delete.js — DELETE /users/:id (soft) + PATCH /users/:id/restore. */

import prisma from '../../../src/lib/storage/prisma.js';
import { createThrowawayUser, deleteThrowawayUser } from '../testAccounts.js';

export async function runSoftDeleteTests(h, ctx) {
  const { test, section, req } = h;

  section('8. Soft Delete + Restore');

  // A disposable target, not the real shared Employee test account — soft-
  // delete/restore is entirely admin-cookie-driven (never needs the target
  // to log in), and using a throwaway user here means this destructive round
  // trip can never momentarily disappear the real Employee account from a
  // live manual-testing session running at the same time as this suite.
  const candidate = await createThrowawayUser(prisma, { role: ['EMPLOYEE'] });

  await test('Self delete → 400', async () => {
    const { status, json } = await req('DELETE', `/api/v1/users/${ctx.adminId}`, { cookie: ctx.adminCookie });
    return { pass: status === 400, detail: json?.error?.message };
  });

  await test('Soft delete target → 200 + deletedAt set', async () => {
    const { json, status } = await req('DELETE', `/api/v1/users/${candidate.id}`, { cookie: ctx.adminCookie });
    return {
      pass: status === 200 && json?.data?.user?.deletedAt !== null,
      detail: `deletedAt=${json?.data?.user?.deletedAt}`,
    };
  });

  await test('Deleted target disappears from list', async () => {
    const { json } = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: ctx.adminCookie });
    const ids = (json?.data ?? []).map((u) => u.id);
    return { pass: !ids.includes(candidate.id), detail: `still in list: ${ids.includes(candidate.id)}` };
  });

  await test('Double-delete → 409', async () => {
    const { status } = await req('DELETE', `/api/v1/users/${candidate.id}`, { cookie: ctx.adminCookie });
    return { pass: status === 409 };
  });

  await test('Restore target → 200 + deletedAt cleared', async () => {
    const { json, status } = await req('PATCH', `/api/v1/users/${candidate.id}/restore`, { cookie: ctx.adminCookie });
    return {
      pass: status === 200 && json?.data?.user?.deletedAt === null,
      detail: `deletedAt=${json?.data?.user?.deletedAt}`,
    };
  });

  await test('Double-restore → 409', async () => {
    const { status } = await req('PATCH', `/api/v1/users/${candidate.id}/restore`, { cookie: ctx.adminCookie });
    return { pass: status === 409 };
  });

  await test('Restored target reappears in list', async () => {
    const { json } = await req('GET', '/api/v1/users?role=EMPLOYEE', { cookie: ctx.adminCookie });
    const ids = (json?.data ?? []).map((u) => u.id);
    return { pass: ids.includes(candidate.id), detail: `in list: ${ids.includes(candidate.id)}` };
  });

  await test('Cleanup: delete the disposable target', async () => {
    await deleteThrowawayUser(prisma, candidate.id);
    return { pass: true };
  });
}
