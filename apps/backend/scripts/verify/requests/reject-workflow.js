/** reject-workflow.js — reject requires a comment, transitions to REJECTED. */

import { INTERNET_FORM } from './fixtures.js';

export async function runRejectWorkflowTests(h, ctx) {
  const { test, section, req } = h;

  section('Approval workflow — reject');

  await test('Employee submits a fresh request for reject test', async () => {
    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie, body: { requestTypeId: ctx.internetTypeId, formData: INTERNET_FORM, submit: true },
    });
    if (status !== 201 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}` };
    ctx.submittedRequestId = json.data.id;
    return { pass: true };
  });

  await test('Reject without comment rejected (400)', async () => {
    const { status } = await req('POST', `/api/v1/requests/${ctx.submittedRequestId}/reject`, { cookie: ctx.managerCookie, body: {} });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('Manager rejects with comment → REJECTED', async () => {
    const { status, json } = await req('POST', `/api/v1/requests/${ctx.submittedRequestId}/reject`, {
      cookie: ctx.managerCookie, body: { comment: 'Insufficient justification' },
    });
    return status === 200 && json?.data?.status === 'REJECTED' ? { pass: true } : { pass: false, detail: `status ${status}` };
  });
}
