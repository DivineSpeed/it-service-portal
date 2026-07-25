/** completion-outcome.js — POST /requests/:id/complete with {outcome, comment}.
 * No existing test exercised start/complete at all before this — a real,
 * pre-existing coverage gap, not just new-feature coverage. */

import prisma from '../../../src/lib/storage/prisma.js';

async function makeApprovedFixture(ctx, title) {
  return prisma.request.create({
    data: {
      title,
      status: 'APPROVED',
      requesterId: ctx.employeeId,
      requestTypeId: ctx.internetTypeId,
      assigneeId: ctx.adminId,
      assignedAt: new Date(),
    },
    select: { id: true },
  });
}

export async function runCompletionOutcomeTests(h, ctx) {
  const { test, section, req } = h;

  section('Completion outcome — POST /requests/:id/complete');

  let failedFixtureId = null;
  let defaultFixtureId = null;

  await test('Setup: two fresh APPROVED requests assigned to admin.it', async () => {
    if (!ctx.adminId || !ctx.employeeId || !ctx.internetTypeId) return { pass: false, detail: 'Missing prerequisites' };
    const [a, b] = await Promise.all([
      makeApprovedFixture(ctx, `Completion outcome test (failed) ${Date.now()}`),
      makeApprovedFixture(ctx, `Completion outcome test (default) ${Date.now()}`),
    ]);
    failedFixtureId = a.id;
    defaultFixtureId = b.id;
    return { pass: Boolean(failedFixtureId && defaultFixtureId) };
  });

  await test('Start both requests (admin.it is the assignee)', async () => {
    if (!failedFixtureId || !defaultFixtureId) return { pass: true };
    const [a, b] = await Promise.all([
      req('POST', `/api/v1/requests/${failedFixtureId}/start`, { cookie: ctx.adminCookie }),
      req('POST', `/api/v1/requests/${defaultFixtureId}/start`, { cookie: ctx.adminCookie }),
    ]);
    return a.status === 200 && b.status === 200
      ? { pass: true }
      : { pass: false, detail: `statuses ${a.status}, ${b.status}` };
  });

  await test('Completing as FAILED with no comment → 400', async () => {
    if (!failedFixtureId) return { pass: true };
    const { status } = await req('POST', `/api/v1/requests/${failedFixtureId}/complete`, {
      cookie: ctx.adminCookie, body: { outcome: 'FAILED' },
    });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Completing as FAILED with a comment → 200, timeline event carries outcome+comment', async () => {
    if (!failedFixtureId) return { pass: true };
    const { status } = await req('POST', `/api/v1/requests/${failedFixtureId}/complete`, {
      cookie: ctx.adminCookie, body: { outcome: 'FAILED', comment: 'Part not in stock' },
    });
    if (status !== 200) return { pass: false, detail: `status ${status}` };

    const { json } = await req('GET', `/api/v1/requests/${failedFixtureId}`, { cookie: ctx.adminCookie });
    const completedEvent = (json?.data?.progressEvents ?? []).find((e) => e.type === 'COMPLETED');
    return completedEvent?.outcome === 'FAILED' && completedEvent?.comment === 'Part not in stock'
      ? { pass: true }
      : { pass: false, detail: `event=${JSON.stringify(completedEvent)}` };
  });

  await test('Completing with no body at all defaults to outcome=SUCCESS (bulk-complete shape)', async () => {
    if (!defaultFixtureId) return { pass: true };
    const { status } = await req('POST', `/api/v1/requests/${defaultFixtureId}/complete`, { cookie: ctx.adminCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };

    const { json } = await req('GET', `/api/v1/requests/${defaultFixtureId}`, { cookie: ctx.adminCookie });
    const completedEvent = (json?.data?.progressEvents ?? []).find((e) => e.type === 'COMPLETED');
    return completedEvent?.outcome === 'SUCCESS'
      ? { pass: true }
      : { pass: false, detail: `event=${JSON.stringify(completedEvent)}` };
  });

  await test('Cleanup: delete both fixture requests', async () => {
    const ids = [failedFixtureId, defaultFixtureId].filter(Boolean);
    if (ids.length) await prisma.request.deleteMany({ where: { id: { in: ids } } });
    return { pass: true };
  });
}
