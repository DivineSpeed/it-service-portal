/**
 * standard-chain.js — Signature requirement (STANDARD chain: Manager → GD)
 * + PDF endpoint coverage. Both build on the same standardRequestId.
 */

import prisma from '../../../src/lib/storage/prisma.js';
import { INTERNET_FORM, ensureSignature } from './fixtures.js';

export async function runStandardChainTests(h, ctx) {
  const { test, section, req } = h;

  section('Signature requirement — approve/submit require a saved default');

  await test('Employee submits Accès Internet (STANDARD → 2 steps), manager-owned field filtered out', async () => {
    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie,
      body: { requestTypeId: ctx.internetTypeId, formData: INTERNET_FORM, submit: true },
    });
    if (status !== 201 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}` };
    const steps = json?.data?.approvalSteps ?? [];
    if (steps.length !== 2) return { pass: false, detail: `expected 2 steps, got ${steps.length}` };
    ctx.standardRequestId = json.data.id;
    // formData isn't returned on the create response — confirm via detail fetch.
    const detail = await req('GET', `/api/v1/requests/${ctx.standardRequestId}`, { cookie: ctx.employeeCookie });
    const filtered = detail.json?.data?.formData?.accessHours === undefined;
    return filtered ? { pass: true } : { pass: false, detail: `accessHours leaked through: ${detail.json?.data?.formData?.accessHours}` };
  });

  await test('Employee cannot approve their own request (NOT_CURRENT_APPROVER)', async () => {
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.standardRequestId}/approve`, { cookie: ctx.employeeCookie, body: {} });
    return status === 403 && json?.error?.code === 'NOT_CURRENT_APPROVER'
      ? { pass: true } : { pass: false, detail: `status ${status}, code=${json?.error?.code}` };
  });

  await test('Manager approves step 1, sets their own owned field (accessHours) → advances to GD', async () => {
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.standardRequestId}/approve`, {
      cookie: ctx.managerCookie,
      body: { comment: 'Approved by line manager', formData: { accessHours: 'morning', fullName: 'SHOULD-NOT-OVERRIDE' } },
    });
    if (status !== 200 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}` };
    const pending = (json?.data?.approvalSteps ?? []).find((s) => s.status === 'PENDING');
    if (pending?.stepType !== 'GENERAL_DIRECTOR') return { pass: false, detail: `expected GD pending, got ${pending?.stepType}` };
    const detail = await req('GET', `/api/v1/requests/${ctx.standardRequestId}`, { cookie: ctx.managerCookie });
    const fd = detail.json?.data?.formData ?? {};
    if (fd.accessHours !== 'morning') return { pass: false, detail: `manager-owned field didn't persist: ${fd.accessHours}` };
    if (fd.fullName !== 'Ahmed Ben Ali') return { pass: false, detail: `REQUESTER-owned field was overridden by approver: ${fd.fullName}` };
    return { pass: true };
  });

  await test('GD cannot approve before saving a signature (400 SIGNATURE_REQUIRED)', async () => {
    // GD always has a real signature by seed design — clear it here to
    // actually reach the "never signed" path this test claims to check.
    await prisma.user.update({ where: { id: ctx.signatureSnapshots.gd.id }, data: { signatureImage: null } });
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.standardRequestId}/approve`, { cookie: ctx.gdCookie, body: {} });
    return status === 400 && json?.error?.code === 'SIGNATURE_REQUIRED'
      ? { pass: true } : { pass: false, detail: `status ${status}, code=${json?.error?.code}` };
  });

  await test('GD saves a default signature', async () => (await ensureSignature(h, ctx.gdCookie)) ? { pass: true } : { pass: false });

  await test('GD approves step 2 → request fully APPROVED, auto-assigned', async () => {
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.standardRequestId}/approve`, { cookie: ctx.gdCookie, body: {} });
    if (status !== 200 || json?.data?.status !== 'APPROVED') return { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}` };
    return json?.data?.assignee?.id ? { pass: true } : { pass: false, detail: 'expected auto-assignment on APPROVED' };
  });

  section('PDF endpoint — auth, status gate, bytes');

  await test('Unauthenticated request is rejected (401)', async () => {
    const { status } = await req('GET', `/api/v1/requests/${ctx.standardRequestId}/pdf`, {});
    return status === 401 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('IT Head Dick (dual-role, no step on this STANDARD chain) can still view the PDF — global visibility, not participant-only', async () => {
    const { status } = await req('GET', `/api/v1/requests/${ctx.standardRequestId}/pdf`, { cookie: ctx.itDickCookie });
    return status === 200 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Approved request serves a real PDF (200, correct bytes)', async () => {
    const { status, res, buffer } = await req('GET', `/api/v1/requests/${ctx.standardRequestId}/pdf`, { cookie: ctx.employeeCookie, raw: true });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const contentType = res.headers.get('content-type') ?? '';
    const header = buffer.slice(0, 5).toString('latin1');
    if (!contentType.includes('application/pdf')) return { pass: false, detail: `content-type=${contentType}` };
    return header === '%PDF-' ? { pass: true } : { pass: false, detail: `bad PDF header: ${header}` };
  });

  await test('A freshly-submitted (not yet approved) request has no PDF yet (404)', async () => {
    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie, body: { requestTypeId: ctx.internetTypeId, formData: INTERNET_FORM, submit: true },
    });
    const freshId = json?.data?.id;
    const { status: pdfStatus, json: pdfJson } = await req('GET', `/api/v1/requests/${freshId}/pdf`, { cookie: ctx.employeeCookie });
    return status === 201 && pdfStatus === 404 && pdfJson?.error?.code === 'PDF_NOT_AVAILABLE'
      ? { pass: true } : { pass: false, detail: `submit=${status}, pdf=${pdfStatus}` };
  });
}
