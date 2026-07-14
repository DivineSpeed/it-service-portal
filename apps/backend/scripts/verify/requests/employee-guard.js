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
}
