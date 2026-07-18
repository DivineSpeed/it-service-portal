/** routing-fulfillment.js — Phase 5: assignment rules, auto-assign, NONE-preset instant-approve. */

import prisma from '../../../src/lib/prisma.js';
import { sampleFormTemplate } from './fixtures.js';
import { createThrowawayUser, deleteThrowawayUser } from '../testAccounts.js';

export async function runRoutingFulfillmentTests(h, ctx) {
  const { test, section, req } = h;

  section('Phase 5 routing & fulfillment');

  await test('Routing rule HX-1/ST-1 targets the logged IT admin (matches ahmed.benali\'s real seeded subsidiary/site)', async () => {
    if (!ctx.hasDispatcherLogin || !ctx.adminId) return { pass: true };
    const { status } = await req('POST', '/api/v1/assignment-rules', {
      cookie: ctx.dispatcherCookie, body: { subsidiary: 'HX-1', site: 'ST-1', assigneeUserId: ctx.adminId, isActive: true },
    });
    return status === 200 || status === 201 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  let pcRequestId = null;

  await test('STANDARD (PC Portable) submit auto-assigns immediately from the matching rule', async () => {
    const form = {
      subsidiary: 'HX-1', site: 'ST-1', service: 'Information Technology', fullName: 'Ahmed Ben Ali',
      marque: 'Dell', configuration: 'i7 / 16GB / 512SSD', accessoires: 'Sacoche',
      serialNumber: `SN-${Date.now()}`, usageType: 'fixed',
    };
    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie, body: { requestTypeId: ctx.pcTypeId, formData: form, submit: true },
    });
    if (status !== 201) return { pass: false, detail: `status ${status}` };
    const assignee = json?.data?.assignee?.id ?? null;
    pcRequestId = json?.data?.id ?? null;
    return assignee ? { pass: true } : { pass: false, detail: 'expected an assignee on SUBMITTED (auto-assign at submit)' };
  });

  await test('Dispatcher creates a temporary NONE-preset type for the instant-approve test', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const { status, json } = await req('POST', '/api/v1/request-types', {
      cookie: ctx.dispatcherCookie,
      body: {
        name: `Instant Approve ${Date.now()}`, categoryId: ctx.accessCategoryId,
        approvalChainPreset: 'NONE', formTemplate: sampleFormTemplate,
      },
    });
    if (status !== 201) return { pass: false, detail: `status ${status}` };
    ctx.noneTypeId = json.data?.id ?? null;
    return ctx.noneTypeId ? { pass: true } : { pass: false, detail: 'no id returned' };
  });

  await test('NONE preset auto-approves and auto-assigns immediately for HX-1/ST-1', async () => {
    if (!ctx.noneTypeId) return { pass: true };
    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie,
      body: { requestTypeId: ctx.noneTypeId, formData: { note: 'test', ack: true }, submit: true },
    });
    if (status !== 201 || json?.data?.status !== 'APPROVED') return { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}` };
    ctx.noneApprovedId = json?.data?.id;
    const assignee = json?.data?.assignee?.id ?? null;
    return assignee ? { pass: true } : { pass: false, detail: 'expected assignee on APPROVED NONE preset request' };
  });

  await test('NONE preset instant-approve also generated a PDF (eager trigger)', async () => {
    if (!ctx.noneApprovedId) return { pass: true };
    const { status, res, buffer } = await req('GET', `/api/v1/requests/${ctx.noneApprovedId}/pdf`, { cookie: ctx.employeeCookie, raw: true });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const header = buffer.slice(0, 5).toString('latin1');
    return header === '%PDF-' ? { pass: true } : { pass: false, detail: `bad PDF header: ${header}` };
  });

  await test('Dispatcher deletes the temporary NONE-preset type (cleanup)', async () => {
    if (!ctx.hasDispatcherLogin || !ctx.noneTypeId) return { pass: true };
    const { status } = await req('DELETE', `/api/v1/request-types/${ctx.noneTypeId}`, { cookie: ctx.dispatcherCookie });
    return status === 200 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('IT admin sees assigned approved requests', async () => {
    if (!ctx.noneApprovedId) return { pass: true };
    const { status, json } = await req('GET', '/api/v1/requests?status=APPROVED', { cookie: ctx.adminCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    return (json?.data ?? []).some((r) => r.id === ctx.noneApprovedId) ? { pass: true } : { pass: false, detail: 'assigned approved request not visible to IT admin' };
  });

  await test('Dispatcher can view all non-draft requests', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const { status, json } = await req('GET', '/api/v1/requests?status=SUBMITTED', { cookie: ctx.dispatcherCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    return Array.isArray(json?.data) ? { pass: true } : { pass: false, detail: 'expected data array' };
  });

  await test('Only dispatcher can assign request', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const itList = await req('GET', '/api/v1/users?role=IT_ADMINISTRATOR&limit=10', { cookie: ctx.adminCookie });
    const targetAdminId = itList.json?.data?.find((u) => u.username === 'admin.it')?.id;
    if (!targetAdminId) return { pass: false, detail: 'admin.it not found' };

    const denied = await req('PATCH', `/api/v1/requests/${ctx.standardRequestId}/assign`, { cookie: ctx.adminCookie, body: { assigneeUserId: targetAdminId } });
    if (denied.status !== 403) return { pass: false, detail: `non-dispatcher assign status ${denied.status}` };

    const allowed = await req('PATCH', `/api/v1/requests/${ctx.standardRequestId}/assign`, { cookie: ctx.dispatcherCookie, body: { assigneeUserId: targetAdminId } });
    return allowed.status === 200 ? { pass: true } : { pass: false, detail: `dispatcher assign status ${allowed.status}` };
  });

  // ── 8N/N11b: the downgrade guard/cascade must catch a SUBMITTED request
  // that already has a real assignee (routing rules auto-assign at
  // submission, before the chain finishes approving) — not just
  // APPROVED/IN_PROGRESS. admin.it's PC Portable auto-assignment above is
  // exactly that case (still SUBMITTED, has an assignee).
  //
  // The destructive downgrade itself now runs against a disposable account
  // instead of the real, shared admin.it — a forced downgrade's cascade
  // unassigns EVERY request currently assigned to the target, not just this
  // test's own fixture, which previously risked silently stripping real
  // demo/manual-test data assigned to admin.it whenever this test happened
  // to run. Reassign the auto-assigned fixture to the throwaway account
  // first (a normal, non-destructive reassign), then downgrade only that
  // account — no real rule/assignment is ever touched, so cleanup is just
  // deleting the throwaway user.
  let throwawayAdmin = null;

  await test('Setup: reassign the PC Portable fixture to a disposable IT admin (isolates the destructive downgrade test)', async () => {
    if (!ctx.hasDispatcherLogin || !ctx.adminId || !pcRequestId) return { pass: true };

    throwawayAdmin = await createThrowawayUser(prisma, { role: ['IT_ADMINISTRATOR'] });

    const { status } = await req('PATCH', `/api/v1/requests/${pcRequestId}/assign`, {
      cookie: ctx.dispatcherCookie, body: { assigneeUserId: throwawayAdmin.id },
    });
    return status === 200 ? { pass: true } : { pass: false, detail: `reassign status ${status}` };
  });

  await test('Downgrading the disposable admin without force → 409, counts the still-SUBMITTED assigned request (N11b)', async () => {
    if (!throwawayAdmin || !pcRequestId) return { pass: true };

    const { status, json } = await req('PATCH', `/api/v1/users/${throwawayAdmin.id}/role`, {
      cookie: ctx.dispatcherCookie, body: { role: ['EMPLOYEE'] },
    });
    const count = json?.error?.fields?.assignedRequestsCount ?? 0;
    return status === 409 && json?.error?.code === 'HAS_ASSIGNED_REQUESTS' && count >= 1
      ? { pass: true }
      : { pass: false, detail: `status ${status}, code=${json?.error?.code}, count=${count}` };
  });

  await test('Force-downgrading the disposable admin unassigns the SUBMITTED request (N11b cascade)', async () => {
    if (!throwawayAdmin || !pcRequestId) return { pass: true };

    const { status } = await req('PATCH', `/api/v1/users/${throwawayAdmin.id}/role`, {
      cookie: ctx.dispatcherCookie, body: { role: ['EMPLOYEE'], force: true },
    });
    if (status !== 200) return { pass: false, detail: `status ${status}` };

    const { json: reqJson } = await req('GET', `/api/v1/requests/${pcRequestId}`, { cookie: ctx.dispatcherCookie });
    if (reqJson?.data?.assignee != null) {
      return { pass: false, detail: `still assigned to ${reqJson?.data?.assignee?.id}` };
    }

    // The unassignment event itself must be tagged reason=ROLE_CHANGE so the
    // timeline can say "automatically unassigned following a role change",
    // not read like a deliberate per-request dispatcher action.
    const events = reqJson?.data?.assignmentEvents ?? [];
    const unassignEvent = events.at(-1);
    return unassignEvent?.reason === 'ROLE_CHANGE'
      ? { pass: true }
      : { pass: false, detail: `expected reason=ROLE_CHANGE on the last event, got ${JSON.stringify(unassignEvent)}` };
  });

  await test('Cleanup: delete the disposable admin + the PC Portable fixture', async () => {
    await deleteThrowawayUser(prisma, throwawayAdmin?.id);
    if (pcRequestId) await prisma.request.delete({ where: { id: pcRequestId } }).catch(() => {});
    return { pass: true };
  });

  // ── Timeline self-heal regression: a request whose assigneeId was set
  // directly (bypassing createRequest/submitDraft's own event-write — the
  // exact shape of pre-existing seed/demo fixtures, or any request that
  // predates RequestAssignmentEvent) must not have its real, original
  // assignment silently vanish from the timeline the first time it's
  // reassigned/unassigned through the normal API.
  let legacyRequestId = null;

  await test('Setup: create a request with assigneeId set directly, no assignment-event history (simulates pre-history seed data)', async () => {
    if (!ctx.employeeId || !ctx.adminId || !ctx.internetTypeId) return { pass: false, detail: 'Missing prerequisites' };
    const legacyAssignedAt = new Date('2026-01-01T09:00:00.000Z');
    const created = await prisma.request.create({
      data: {
        title: `Legacy no-history fixture ${Date.now()}`,
        status: 'SUBMITTED',
        requesterId: ctx.employeeId,
        requestTypeId: ctx.internetTypeId,
        assigneeId: ctx.adminId,
        assignedAt: legacyAssignedAt,
        submittedAt: legacyAssignedAt,
      },
      select: { id: true },
    });
    legacyRequestId = created.id;
    return { pass: Boolean(legacyRequestId) };
  });

  await test('First real reassignment on it backfills the missing original entry instead of losing it', async () => {
    if (!ctx.hasDispatcherLogin || !legacyRequestId) return { pass: true };

    const { status } = await req('PATCH', `/api/v1/requests/${legacyRequestId}/assign`, {
      cookie: ctx.dispatcherCookie, body: { assigneeUserId: null },
    });
    if (status !== 200) return { pass: false, detail: `assign status ${status}` };

    const { json } = await req('GET', `/api/v1/requests/${legacyRequestId}`, { cookie: ctx.dispatcherCookie });
    const events = json?.data?.assignmentEvents ?? [];
    if (events.length !== 2) return { pass: false, detail: `expected 2 events (backfilled + real), got ${events.length}: ${JSON.stringify(events)}` };

    const [first, second] = events;
    const firstOk = first.assignee?.id === ctx.adminId && first.assignedBy == null;
    const secondOk = second.assignee == null && second.assignedBy?.id != null;
    return firstOk && secondOk
      ? { pass: true }
      : { pass: false, detail: `first=${JSON.stringify(first)}, second=${JSON.stringify(second)}` };
  });

  await test('Cleanup: delete the legacy fixture request', async () => {
    if (!legacyRequestId) return { pass: true };
    await prisma.request.delete({ where: { id: legacyRequestId } });
    return { pass: true };
  });
}
