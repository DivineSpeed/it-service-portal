/**
 * extended-chain.js — EXTENDED chain (Accès VPN), full 4-step flow
 * (Manager → GD → IT Head Dick → IT Head PGH) + templateVersion lock.
 */

import prisma from '../../../src/lib/storage/prisma.js';
import { VPN_FORM, ensureSignature } from './fixtures.js';

// The VPN template's periodEnd carries `disallowPast: true` — these fixture
// dates must stay relative to "now", not a fixed future-looking string that
// eventually becomes the past itself and starts failing this suite.
function isoDaysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export async function runExtendedChainTests(h, ctx) {
  const { test, section, req } = h;

  section('Approval workflow — EXTENDED chain (Accès VPN), full 4-step + templateVersion lock');

  await test('Employee submits Accès VPN (EXTENDED → 4 steps), IT-owned field filtered out', async () => {
    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie, body: { requestTypeId: ctx.vpnTypeId, formData: VPN_FORM, submit: true },
    });
    if (status !== 201 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}` };
    const steps = json?.data?.approvalSteps ?? [];
    if (steps.length !== 4) return { pass: false, detail: `expected 4 steps, got ${steps.length}` };
    ctx.vpnRequestId = json.data.id;
    const detail = await req('GET', `/api/v1/requests/${ctx.vpnRequestId}`, { cookie: ctx.employeeCookie });
    const filtered = detail.json?.data?.formData?.tokenSerial === undefined;
    return filtered ? { pass: true } : { pass: false, detail: `tokenSerial leaked through: ${detail.json?.data?.formData?.tokenSerial}` };
  });

  await test('Manager approves VPN step 1 → GD step pending', async () => {
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.vpnRequestId}/approve`, { cookie: ctx.managerCookie, body: {} });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const pending = (json?.data?.approvalSteps ?? []).find((s) => s.status === 'PENDING');
    return pending?.stepType === 'GENERAL_DIRECTOR' ? { pass: true } : { pass: false, detail: `pending=${pending?.stepType}` };
  });

  await test('GD approves VPN step 2 (signature already saved) → IT Dick step pending', async () => {
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.vpnRequestId}/approve`, { cookie: ctx.gdCookie, body: {} });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const pending = (json?.data?.approvalSteps ?? []).find((s) => s.status === 'PENDING');
    return pending?.stepType === 'INFO_RESP_DICK' ? { pass: true } : { pass: false, detail: `pending=${pending?.stepType}` };
  });

  await test('IT Head Dick cannot approve before saving a signature (400 SIGNATURE_REQUIRED)', async () => {
    await prisma.user.update({ where: { id: ctx.signatureSnapshots.itDick.id }, data: { signatureImage: null } });
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.vpnRequestId}/approve`, { cookie: ctx.itDickCookie, body: {} });
    return status === 400 && json?.error?.code === 'SIGNATURE_REQUIRED'
      ? { pass: true } : { pass: false, detail: `status ${status}, code=${json?.error?.code}` };
  });

  await test('IT Head Dick saves a default signature', async () => (await ensureSignature(h, ctx.itDickCookie)) ? { pass: true } : { pass: false });

  await test('IT Head Dick cannot set periodEnd before periodStart (VPN template\'s compareField constraint)', async () => {
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.vpnRequestId}/approve`, {
      cookie: ctx.itDickCookie,
      body: {
        formData: {
          tokenSerial: 'TK-999001', deviceSerial: 'MDM-100200',
          periodStart: isoDaysFromNow(120), periodEnd: isoDaysFromNow(30),
        },
      },
    });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}, body=${JSON.stringify(json)}` };
  });

  await test('IT Head Dick approves step 3, sets their own owned equipment fields → IT Head PGH pending', async () => {
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.vpnRequestId}/approve`, {
      cookie: ctx.itDickCookie,
      body: {
        formData: {
          tokenSerial: 'TK-999001', deviceSerial: 'MDM-100200',
          periodStart: isoDaysFromNow(30), periodEnd: isoDaysFromNow(120),
        },
      },
    });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const pending = (json?.data?.approvalSteps ?? []).find((s) => s.status === 'PENDING');
    if (pending?.stepType !== 'INFO_RESP_PGH') return { pass: false, detail: `pending=${pending?.stepType}` };
    const detail = await req('GET', `/api/v1/requests/${ctx.vpnRequestId}`, { cookie: ctx.itDickCookie });
    const fd = detail.json?.data?.formData ?? {};
    return fd.tokenSerial === 'TK-999001' && fd.deviceSerial === 'MDM-100200'
      && fd.periodStart === isoDaysFromNow(30) && fd.periodEnd === isoDaysFromNow(120)
      ? { pass: true } : { pass: false, detail: `IT-owned fields didn't persist: ${JSON.stringify(fd)}` };
  });

  await test('IT Head PGH cannot approve before saving a signature (400 SIGNATURE_REQUIRED)', async () => {
    await prisma.user.update({ where: { id: ctx.signatureSnapshots.itPgh.id }, data: { signatureImage: null } });
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.vpnRequestId}/approve`, { cookie: ctx.itPghCookie, body: {} });
    return status === 400 && json?.error?.code === 'SIGNATURE_REQUIRED'
      ? { pass: true } : { pass: false, detail: `status ${status}, code=${json?.error?.code}` };
  });

  await test('IT Head PGH saves a default signature', async () => (await ensureSignature(h, ctx.itPghCookie)) ? { pass: true } : { pass: false });

  await test('A disallowPast field going stale while waiting on a later step does not block that later, unrelated approver', async () => {
    // periodEnd is owned by INFO_RESP_DICK, not INFO_RESP_PGH — IT Head Dick
    // set it validly (in the future) two steps ago. Backdate it directly
    // here to simulate real time passing while the request sat waiting on
    // this final step, and confirm IT Head PGH's own approval — which
    // doesn't touch periodEnd at all — isn't blocked by a disallowPast
    // field they don't own and have no way to fix.
    // Both dates move into the past together (periodEnd still >= periodStart)
    // so this isolates disallowPast from compareField — a real "time passed"
    // scenario, not an inconsistent pair that would also (correctly) trip
    // the still-unconditional compareField check.
    const before = await prisma.request.findUnique({ where: { id: ctx.vpnRequestId } });
    await prisma.request.update({
      where: { id: ctx.vpnRequestId },
      data: { formData: { ...before.formData, periodStart: '2020-01-01', periodEnd: '2020-02-01' } },
    });

    const { status, json } = await req('POST', `/api/v1/requests/${ctx.vpnRequestId}/approve`, { cookie: ctx.itPghCookie, body: {} });
    return status === 200 && json?.data?.status === 'APPROVED'
      ? { pass: true } : { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}, body=${JSON.stringify(json)}` };
  });

  await test('templateVersion/snapshot lock: request keeps its original snapshot after the live type is edited', async () => {
    if (!ctx.hasDispatcherLogin) return { pass: true };
    const before = await req('GET', `/api/v1/requests/${ctx.vpnRequestId}`, { cookie: ctx.adminCookie });
    const originalVersion = before.json?.data?.templateVersion;
    const originalSnapshot = JSON.stringify(before.json?.data?.templateSnapshot);

    const typeBefore = await req('GET', `/api/v1/request-types/${ctx.vpnTypeId}`, { cookie: ctx.dispatcherCookie });
    const bump = await req('PATCH', `/api/v1/request-types/${ctx.vpnTypeId}`, {
      cookie: ctx.dispatcherCookie,
      body: { formTemplate: typeBefore.json?.data?.formTemplate },
    });
    if (bump.status !== 200) return { pass: false, detail: `type update failed: ${bump.status}` };
    const newTypeVersion = bump.json?.data?.templateVersion;

    const after = await req('GET', `/api/v1/requests/${ctx.vpnRequestId}`, { cookie: ctx.adminCookie });
    const stillOriginalVersion = after.json?.data?.templateVersion === originalVersion;
    const stillOriginalSnapshot = JSON.stringify(after.json?.data?.templateSnapshot) === originalSnapshot;

    if (newTypeVersion <= originalVersion) return { pass: false, detail: `live type version didn't bump: ${newTypeVersion}` };
    return stillOriginalVersion && stillOriginalSnapshot
      ? { pass: true }
      : { pass: false, detail: `request drifted: version ${after.json?.data?.templateVersion} (expected ${originalVersion})` };
  });
}
