/**
 * approver-config.js — R2-803: a jobTitle-resolved approval step with no
 * currently-active titleholder fails cleanly (400 APPROVER_NOT_CONFIGURED),
 * not a 500 or a half-created request.
 *
 * Simulated by temporarily deactivating the real IT Head PGH account (the
 * least-central of the 3 titled roles to the rest of this suite, and the
 * last step in the EXTENDED chain) for the span of one request-submission
 * attempt, then immediately reactivating — same guaranteed-restore pattern
 * already used by employee-guard.js's MANAGER_INACTIVE test.
 */

import prisma from '../../../src/lib/storage/prisma.js';
import { VPN_FORM } from './fixtures.js';

export async function runApproverConfigTests(h, ctx) {
  const { test, section, req } = h;

  section('Approver resolution — missing titleholder (R2-803)');

  await test('Submitting a chain whose titled step has no active titleholder → 400 APPROVER_NOT_CONFIGURED', async () => {
    const pghId = ctx.signatureSnapshots.itPgh.id;
    await prisma.user.update({ where: { id: pghId }, data: { isActive: false } });

    let status, json;
    try {
      ({ status, json } = await req('POST', '/api/v1/requests', {
        cookie: ctx.employeeCookie,
        body: { requestTypeId: ctx.vpnTypeId, formData: VPN_FORM, submit: true },
      }));
    } finally {
      // Always reactivate — other tests and real usage need IT Head PGH active.
      await prisma.user.update({ where: { id: pghId }, data: { isActive: true } });
    }

    return status === 400 && json?.error?.code === 'APPROVER_NOT_CONFIGURED'
      ? { pass: true } : { pass: false, detail: `status ${status}, code=${json?.error?.code}` };
  });

  await test('No orphaned Request row was created by the failed submission above', async () => {
    const { json } = await req('GET', '/api/v1/requests?mine=true&limit=50', { cookie: ctx.employeeCookie });
    const rows = json?.data ?? [];
    const draftLike = rows.filter((r) => r.status === 'DRAFT' && !r.title);
    return draftLike.length === 0 ? { pass: true } : { pass: false, detail: `found ${draftLike.length} stray row(s)` };
  });

  await test('Sanity: with IT Head PGH reactivated, the same chain resolves normally again', async () => {
    const { status, json } = await req('POST', '/api/v1/requests', {
      cookie: ctx.employeeCookie,
      body: { requestTypeId: ctx.vpnTypeId, formData: VPN_FORM, submit: true },
    });
    if (status !== 201 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}` };

    // Cleanup — close this fixture out instead of leaving it pending forever.
    const reject = await req('POST', `/api/v1/requests/${json.data.id}/reject`, {
      cookie: ctx.managerCookie, body: { comment: 'Verify-suite cleanup — R2-803 sanity check' },
    });
    return reject.status === 200 ? { pass: true } : { pass: false, detail: `cleanup reject failed: ${reject.status}` };
  });
}
