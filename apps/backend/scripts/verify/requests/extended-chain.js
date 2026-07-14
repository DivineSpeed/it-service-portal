/**
 * extended-chain.js — EXTENDED chain (Accès VPN), full 4-step flow
 * (Manager → GD → IT Head Dick → IT Head PGH) + templateVersion lock.
 */

import prisma from '../../../src/lib/prisma.js';
import { VPN_FORM, ensureSignature } from './fixtures.js';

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

  await test('IT Head Dick approves step 3, sets their own owned equipment fields → IT Head PGH pending', async () => {
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.vpnRequestId}/approve`, {
      cookie: ctx.itDickCookie,
      body: { formData: { tokenSerial: 'TK-999001', deviceSerial: 'MDM-100200' } },
    });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const pending = (json?.data?.approvalSteps ?? []).find((s) => s.status === 'PENDING');
    if (pending?.stepType !== 'INFO_RESP_PGH') return { pass: false, detail: `pending=${pending?.stepType}` };
    const detail = await req('GET', `/api/v1/requests/${ctx.vpnRequestId}`, { cookie: ctx.itDickCookie });
    const fd = detail.json?.data?.formData ?? {};
    return fd.tokenSerial === 'TK-999001' && fd.deviceSerial === 'MDM-100200'
      ? { pass: true } : { pass: false, detail: `IT-owned fields didn't persist: ${JSON.stringify(fd)}` };
  });

  await test('IT Head PGH cannot approve before saving a signature (400 SIGNATURE_REQUIRED)', async () => {
    await prisma.user.update({ where: { id: ctx.signatureSnapshots.itPgh.id }, data: { signatureImage: null } });
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.vpnRequestId}/approve`, { cookie: ctx.itPghCookie, body: {} });
    return status === 400 && json?.error?.code === 'SIGNATURE_REQUIRED'
      ? { pass: true } : { pass: false, detail: `status ${status}, code=${json?.error?.code}` };
  });

  await test('IT Head PGH saves a default signature', async () => (await ensureSignature(h, ctx.itPghCookie)) ? { pass: true } : { pass: false });

  await test('IT Head PGH approves final step → EXTENDED chain fully APPROVED', async () => {
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.vpnRequestId}/approve`, { cookie: ctx.itPghCookie, body: {} });
    return status === 200 && json?.data?.status === 'APPROVED'
      ? { pass: true } : { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}` };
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
