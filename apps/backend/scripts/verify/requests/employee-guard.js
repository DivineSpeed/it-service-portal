/** employee-guard.js — an employee with no line manager cannot submit. */

import { INTERNET_FORM } from './fixtures.js';

export async function runEmployeeGuardTests(h, ctx) {
  const { test, section, req } = h;

  section('Employee routing guard');

  await test('Employee without manager cannot submit (NO_MANAGER_ASSIGNED)', async () => {
    const meRes = await req('GET', '/api/v1/auth/me', { cookie: ctx.employeeCookie });
    const originalManagerId = meRes.json?.data?.user?.managerId ?? null;

    await req('PATCH', `/api/v1/users/${ctx.employeeId}/manager`, { cookie: ctx.adminCookie, body: { managerId: null } });

    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie, body: { requestTypeId: ctx.internetTypeId, formData: INTERNET_FORM, submit: true },
    });

    if (originalManagerId) {
      await req('PATCH', `/api/v1/users/${ctx.employeeId}/manager`, { cookie: ctx.adminCookie, body: { managerId: originalManagerId } });
    }

    const code = json?.error?.code;
    return status === 400 && code === 'NO_MANAGER_ASSIGNED' ? { pass: true } : { pass: false, detail: `status ${status}, code=${code}` };
  });

  // 8N/N11g: deactivating a manager deliberately does NOT clear managerId
  // (deactivation can be temporary) — but a requester whose manager is
  // currently deactivated should still be blocked from submitting, with a
  // distinct error code from the missing-manager case above.
  await test('Employee with a deactivated manager cannot submit (MANAGER_INACTIVE)', async () => {
    const { json: meJson } = await req('GET', '/api/v1/auth/me', { cookie: ctx.managerCookie });
    const managerId = meJson?.data?.user?.id;
    if (!managerId) return { pass: false, detail: 'Could not resolve manager id' };

    await req('PATCH', `/api/v1/users/${managerId}/status`, { cookie: ctx.adminCookie, body: { isActive: false } });

    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie, body: { requestTypeId: ctx.internetTypeId, formData: INTERNET_FORM, submit: true },
    });

    // Cleanup regardless of outcome — other tests need this manager active.
    await req('PATCH', `/api/v1/users/${managerId}/status`, { cookie: ctx.adminCookie, body: { isActive: true } });

    const code = json?.error?.code;
    return status === 400 && code === 'MANAGER_INACTIVE' ? { pass: true } : { pass: false, detail: `status ${status}, code=${code}` };
  });
}
