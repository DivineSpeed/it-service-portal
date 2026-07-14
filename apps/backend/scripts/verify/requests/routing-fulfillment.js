/** routing-fulfillment.js — Phase 5: assignment rules, auto-assign, NONE-preset instant-approve. */

import { sampleFormTemplate } from './fixtures.js';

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
}
