/**
 * manager-self-and-approve.js — R2-804: a manager submitting their own
 * request stays cleanly isolated from a subordinate's request currently
 * pending their approval — "acting as requester" and "acting as approver"
 * for the same person, at the same time, on two different requests, must
 * never cross-contaminate (pending-approval inbox, my-requests list, or
 * one request's state leaking into the other's).
 */

import { INTERNET_FORM } from './fixtures.js';

export async function runManagerSelfAndApproveTests(h, ctx) {
  const { test, section, req } = h;

  section('Manager self-submission + subordinate approval isolation (R2-804)');

  let subRequestId = null;
  let ownRequestId = null;

  await test("Subordinate (employee) submits a request — pending on their manager", async () => {
    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie, body: { requestTypeId: ctx.internetTypeId, formData: INTERNET_FORM, submit: true },
    });
    if (status !== 201 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}` };
    subRequestId = json.data.id;
    return { pass: true };
  });

  await test('Manager submits their own request — first step (LINE_MANAGER) resolves to GD, not themselves', async () => {
    const managerForm = { ...INTERNET_FORM, fullName: 'Sana Chaabane', service: 'Information Technology' };
    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.managerCookie, body: { requestTypeId: ctx.internetTypeId, formData: managerForm, submit: true },
    });
    if (status !== 201 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}` };
    ownRequestId = json.data.id;
    const pending = (json?.data?.approvalSteps ?? []).find((s) => s.status === 'PENDING');
    return pending?.stepType === 'LINE_MANAGER'
      ? { pass: true } : { pass: false, detail: `pending=${pending?.stepType}` };
  });

  await test("Manager's pending-approval inbox includes the subordinate's request, not their own", async () => {
    const { json } = await req('GET', '/api/v1/requests/pending-approval?limit=50', { cookie: ctx.managerCookie });
    const ids = (json?.data ?? []).map((r) => r.id);
    return ids.includes(subRequestId) && !ids.includes(ownRequestId)
      ? { pass: true } : { pass: false, detail: `ids=${JSON.stringify(ids)}` };
  });

  await test("Manager's own-requests list ('mine=true') includes their own request, not the subordinate's", async () => {
    const { json } = await req('GET', '/api/v1/requests?mine=true&limit=50', { cookie: ctx.managerCookie });
    const ids = (json?.data ?? []).map((r) => r.id);
    return ids.includes(ownRequestId) && !ids.includes(subRequestId)
      ? { pass: true } : { pass: false, detail: `ids=${JSON.stringify(ids)}` };
  });

  await test("Manager approves the subordinate's request — their own still-pending request is untouched", async () => {
    const { status } = await req('POST', `/api/v1/requests/${subRequestId}/approve`, {
      cookie: ctx.managerCookie, body: { formData: { accessHours: 'morning' } },
    });
    if (status !== 200) return { pass: false, detail: `approve status ${status}` };

    const own = await req('GET', `/api/v1/requests/${ownRequestId}`, { cookie: ctx.managerCookie });
    const stillSubmitted = own.json?.data?.status === 'SUBMITTED';
    const stillPendingLineManager = (own.json?.data?.approvalSteps ?? [])
      .find((s) => s.status === 'PENDING')?.stepType === 'LINE_MANAGER';
    return stillSubmitted && stillPendingLineManager
      ? { pass: true } : { pass: false, detail: `own request status=${own.json?.data?.status}` };
  });

  await test('Cleanup: GD approves both remaining requests through to a terminal state', async () => {
    // subRequestId is now pending GD's GENERAL_DIRECTOR step — one call finishes it.
    const r1 = await req('POST', `/api/v1/requests/${subRequestId}/approve`, { cookie: ctx.gdCookie, body: {} });
    // ownRequestId is still pending GD's own LINE_MANAGER step — needs two
    // calls (LINE_MANAGER, then GENERAL_DIRECTOR) since GD resolves both.
    // LINE_MANAGER owns accessHours (required) on this request type, and GD
    // — not the requester — is the one who has to fill it in here.
    const r2a = await req('POST', `/api/v1/requests/${ownRequestId}/approve`, {
      cookie: ctx.gdCookie, body: { formData: { accessHours: 'morning' } },
    });
    const r2b = await req('POST', `/api/v1/requests/${ownRequestId}/approve`, { cookie: ctx.gdCookie, body: {} });
    const ok = r1.status === 200 && r2a.status === 200 && r2b.status === 200 && r2b.json?.data?.status === 'APPROVED';
    return ok ? { pass: true } : { pass: false, detail: `r1=${r1.status} r2a=${r2a.status} r2b=${r2b.status}` };
  });
}
