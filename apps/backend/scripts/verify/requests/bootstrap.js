/**
 * bootstrap.js — logs in every account this suite needs and snapshots the
 * 3 accounts whose signature the signature-requirement tests have to null
 * out (GD, IT Head Dick, IT Head PGH — see cleanup.js for the restore).
 *
 * Test accounts (infra/ldap/seed.ldif):
 *   IT Admin    — CIN: 11223344  password: ITAdmin@123
 *   Employee    — CIN: 12345678  password: Employee@123
 *   Manager     — CIN: 87654321  password: Manager@123
 *   GD          — CIN: 15000001  password: Director@123
 *   IT Head Dick— CIN: 15000002  password: ItDick@123 (dual-role — ctx.dispatcherCookie aliases this)
 *   IT Head PGH — CIN: 15000003  password: ItPgh@123
 *
 * amira.benyoussef (CIN 15000004, renamed from dispatcher.it once 8I retired
 * its special jobTitle) is no longer logged in here — it's now an ordinary
 * IT admin with nothing special to test.
 */

import prisma from '../../../src/lib/storage/prisma.js';

export async function bootstrap(h) {
  const { test: _test, req } = h;
  h.section('Bootstrap: login');

  const ctx = {
    adminCookie: null, employeeCookie: null, managerCookie: null, dispatcherCookie: null,
    gdCookie: null, itDickCookie: null, itPghCookie: null, hasDispatcherLogin: false,
    adminId: null, employeeId: null,
    accessCategoryId: null, internetTypeId: null, vpnTypeId: null, pcTypeId: null, createdTypeId: null,
    standardRequestId: null, submittedRequestId: null, vpnRequestId: null,
    noneTypeId: null, noneApprovedId: null,
    signatureSnapshots: {},
  };

  {
    const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '11223344', password: 'ITAdmin@123' } });
    ctx.adminCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
    if (!ctx.adminCookie || json?.success !== true) { console.error('  ✗ IT Admin login failed — aborting.'); process.exit(1); }
    console.log('  ✓ IT Admin logged in');
  }
  {
    const { json } = await req('GET', '/api/v1/auth/me', { cookie: ctx.adminCookie });
    ctx.adminId = json?.data?.user?.id ?? null;
  }
  {
    const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '12345678', password: 'Employee@123' } });
    ctx.employeeCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
    if (!ctx.employeeCookie || json?.success !== true) { console.error('  ✗ Employee login failed — aborting.'); process.exit(1); }
    console.log('  ✓ Employee logged in');
  }
  {
    const { json } = await req('GET', '/api/v1/auth/me', { cookie: ctx.employeeCookie });
    ctx.employeeId = json?.data?.user?.id ?? null;
  }
  {
    const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '87654321', password: 'Manager@123' } });
    ctx.managerCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
    if (!ctx.managerCookie || json?.success !== true) { console.error('  ✗ Manager login failed — aborting.'); process.exit(1); }
    console.log('  ✓ Manager logged in');
  }
  {
    const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '15000001', password: 'Director@123' } });
    ctx.gdCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
    if (!ctx.gdCookie || json?.success !== true) { console.error('  ✗ GD login failed — aborting.'); process.exit(1); }
    console.log('  ✓ General Director logged in');
  }
  {
    const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '15000002', password: 'ItDick@123' } });
    ctx.itDickCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
    if (!ctx.itDickCookie || json?.success !== true) { console.error('  ✗ IT Head Dick login failed — aborting.'); process.exit(1); }
    console.log('  ✓ IT Head (Dick) logged in');

    // 8I retired the old dispatcher.it account's special jobTitle — dual-role holders
    // (IT_ADMINISTRATOR + MANAGER) inherit its routing/catalog-management
    // duties instead. IT Head Dick is one, so this alias keeps every
    // existing `ctx.dispatcherCookie`/`hasDispatcherLogin` test working
    // unchanged, now genuinely exercising the dual-role gate instead of a
    // retired jobTitle check.
    ctx.dispatcherCookie = ctx.itDickCookie;
    ctx.hasDispatcherLogin = true;
  }
  {
    const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '15000003', password: 'ItPgh@123' } });
    ctx.itPghCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
    if (!ctx.itPghCookie || json?.success !== true) { console.error('  ✗ IT Head PGH login failed — aborting.'); process.exit(1); }
    console.log('  ✓ IT Head (PGH) logged in');
  }

  // These 3 accounts always have a real, generated-or-drawn signature by seed
  // design (see scripts/seed/index.js) — the "cannot approve before saving a
  // signature" tests have to null it out directly in the DB to actually
  // exercise that path. Snapshot the real value now so cleanup.js can put it
  // back, rather than leaving these accounts on the test's throwaway one.
  for (const [key, cin] of [['gd', '15000001'], ['itDick', '15000002'], ['itPgh', '15000003']]) {
    const user = await prisma.user.findUnique({ where: { cin }, select: { id: true, signatureImage: true } });
    ctx.signatureSnapshots[key] = user;
  }

  return ctx;
}
