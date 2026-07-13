/**
 * IT Portal — Requests / Request-Types API Test Suite (Phase 6B–6G)
 * Run: node --env-file=.env scripts/verify-requests.js
 * Requires the backend server to be running on port 3000.
 *
 * Exercises the real, currently-active pilot content (seeded via the 6F7i
 * data reset): "Accès Internet" (STANDARD), "Accès VPN" (EXTENDED), "PC
 * Portable" (STANDARD) — all built on the RootTemplate letterhead.
 *
 * Test accounts (infra/ldap/seed.ldif):
 *   IT Admin    — CIN: 11223344  password: ITAdmin@123
 *   Employee    — CIN: 12345678  password: Employee@123
 *   Manager     — CIN: 87654321  password: Manager@123
 *   Dispatcher  — CIN: 15000004  password: Dispatcher@123
 *   GD          — CIN: 15000001  password: Director@123
 *   IT Head Dick— CIN: 15000002  password: ItDick@123
 *   IT Head PGH — CIN: 15000003  password: ItPgh@123
 */

const BASE = 'http://localhost:3000';

let adminCookie = null;
let employeeCookie = null;
let managerCookie = null;
let dispatcherCookie = null;
let gdCookie = null;
let itDickCookie = null;
let itPghCookie = null;
let hasDispatcherLogin = false;

let adminId = null;
let employeeId = null;

let accessCategoryId = null;
let internetTypeId = null;
let vpnTypeId = null;
let pcTypeId = null;
let createdTypeId = null;

let passCount = 0;
let failCount = 0;

function section(title) {
  console.log(`\n── ${title}`);
}

async function test(label, fn) {
  try {
    const result = await fn();
    const pass = result?.pass !== false;
    if (pass) {
      console.log(`  ✅ ${label}`);
      passCount++;
    } else {
      console.log(`  ❌ ${label}`);
      if (result?.detail) console.log(`     ↳ ${result.detail}`);
      failCount++;
    }
  } catch (e) {
    console.log(`  ❌ ${label}`);
    console.log(`     ↳ ${e.message}`);
    failCount++;
  }
}

async function req(method, path, { body, cookie, raw } = {}) {
  const headers = {};
  if (!raw) headers['Content-Type'] = 'application/json';
  if (cookie) headers['Cookie'] = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (raw) {
    const buffer = Buffer.from(await res.arrayBuffer());
    return { res, buffer, status: res.status };
  }
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = null; }
  return { res, json, status: res.status };
}

// A minimal 1x1 PNG data URL — valid input for POST /signatures.
const FAKE_SIGNATURE_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

async function ensureSignature(cookie) {
  const { status, json } = await req('POST', '/api/v1/signatures', {
    cookie,
    body: { dataUrl: FAKE_SIGNATURE_DATA_URL },
  });
  return status === 201 && json?.success === true;
}

// Generic TipTap-doc shape used only for throwaway create/validation-error
// tests below — not tied to any real pilot content.
const sampleFormTemplate = {
  type: 'doc',
  content: [
    { type: 'paragraph', content: [
      { type: 'variable', attrs: { name: 'note', label: 'Note', type: 'text', required: true, owner: 'REQUESTER' } },
    ] },
    { type: 'paragraph', content: [
      { type: 'variable', attrs: { name: 'ack', label: 'Acknowledge', type: 'checkbox', required: true, owner: 'REQUESTER' } },
    ] },
  ],
};

console.log('\n╔══════════════════════════════════════════╗');
console.log('║  Requests API — Types, Chains, PDF        ║');
console.log('╚══════════════════════════════════════════╝');

section('Bootstrap: login');

{
  const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '11223344', password: 'ITAdmin@123' } });
  adminCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
  if (!adminCookie || json?.success !== true) { console.error('  ✗ IT Admin login failed — aborting.'); process.exit(1); }
  console.log('  ✓ IT Admin logged in');
}
{
  const { json } = await req('GET', '/api/v1/auth/me', { cookie: adminCookie });
  adminId = json?.data?.user?.id ?? null;
}
{
  const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '12345678', password: 'Employee@123' } });
  employeeCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
  if (!employeeCookie || json?.success !== true) { console.error('  ✗ Employee login failed — aborting.'); process.exit(1); }
  console.log('  ✓ Employee logged in');
}
{
  const { json } = await req('GET', '/api/v1/auth/me', { cookie: employeeCookie });
  employeeId = json?.data?.user?.id ?? null;
}
{
  const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '87654321', password: 'Manager@123' } });
  managerCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
  if (!managerCookie || json?.success !== true) { console.error('  ✗ Manager login failed — aborting.'); process.exit(1); }
  console.log('  ✓ Manager logged in');
}
{
  const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '15000004', password: 'Dispatcher@123' } });
  dispatcherCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
  if (!dispatcherCookie || json?.success !== true) {
    console.log('  ⚠ Dispatcher login unavailable — dispatcher-only tests will be skipped');
    hasDispatcherLogin = false;
  } else {
    hasDispatcherLogin = true;
    console.log('  ✓ Dispatcher logged in');
  }
}
{
  const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '15000001', password: 'Director@123' } });
  gdCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
  if (!gdCookie || json?.success !== true) { console.error('  ✗ GD login failed — aborting.'); process.exit(1); }
  console.log('  ✓ General Director logged in');
}
{
  const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '15000002', password: 'ItDick@123' } });
  itDickCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
  if (!itDickCookie || json?.success !== true) { console.error('  ✗ IT Head Dick login failed — aborting.'); process.exit(1); }
  console.log('  ✓ IT Head (Dick) logged in');
}
{
  const { res, json } = await req('POST', '/api/v1/auth/login', { body: { cin: '15000003', password: 'ItPgh@123' } });
  itPghCookie = res.headers.get('set-cookie')?.split(';')[0] ?? null;
  if (!itPghCookie || json?.success !== true) { console.error('  ✗ IT Head PGH login failed — aborting.'); process.exit(1); }
  console.log('  ✓ IT Head (PGH) logged in');
}

section('GET /request-categories — catalog');

await test('Employee sees categories with nested types', async () => {
  const { status, json } = await req('GET', '/api/v1/request-categories?includeTypes=true', { cookie: employeeCookie });
  if (status !== 200 || json?.success !== true) return { pass: false, detail: `status ${status}` };
  const categories = json.data ?? [];
  if (categories.length < 3) return { pass: false, detail: `expected ≥3 categories, got ${categories.length}` };
  const access = categories.find((c) => c.slug === 'access');
  if (!access?.requestTypes?.length) return { pass: false, detail: 'access category should include types' };
  accessCategoryId = access.id;
  return { pass: true };
});

await test('Filter types by categorySlug=access', async () => {
  const { status, json } = await req('GET', '/api/v1/request-types?categorySlug=access', { cookie: employeeCookie });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  const types = json.data ?? [];
  if (types.length < 2) return { pass: false, detail: `expected ≥2 access types (Internet+VPN), got ${types.length}` };
  const allAccess = types.every((t) => t.category?.slug === 'access');
  return allAccess ? { pass: true } : { pass: false, detail: 'not all types in access category' };
});

section('GET /request-types — list & detail');

await test('Resolve the 3 real pilot types', async () => {
  const { json } = await req('GET', '/api/v1/request-types', { cookie: employeeCookie });
  const types = json?.data ?? [];
  internetTypeId = types.find((t) => t.name === 'Accès Internet')?.id ?? null;
  vpnTypeId = types.find((t) => t.name === 'Accès VPN')?.id ?? null;
  pcTypeId = types.find((t) => t.name === 'PC Portable')?.id ?? null;
  const allFound = internetTypeId && vpnTypeId && pcTypeId;
  return allFound ? { pass: true } : { pass: false, detail: `internet=${internetTypeId} vpn=${vpnTypeId} pc=${pcTypeId}` };
});

await test('Employee list excludes formTemplate', async () => {
  const { json } = await req('GET', '/api/v1/request-types', { cookie: employeeCookie });
  const hasTemplate = (json?.data ?? []).some((t) => t.formTemplate !== undefined);
  return hasTemplate ? { pass: false, detail: 'formTemplate should not be on list' } : { pass: true };
});

await test('Employee can fetch type detail with TipTap formTemplate', async () => {
  const { status, json } = await req('GET', `/api/v1/request-types/${internetTypeId}`, { cookie: employeeCookie });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  const type = json?.data;
  return type?.formTemplate?.type === 'doc' && type.formTemplate.content?.length
    ? { pass: true }
    : { pass: false, detail: 'missing TipTap formTemplate (type:"doc" + content[])' };
});

await test('Unknown id returns 404', async () => {
  const { status } = await req('GET', '/api/v1/request-types/00000000-0000-0000-0000-000000000099', { cookie: employeeCookie });
  return status === 404 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

section('POST /request-types — create (dispatcher only) + template validation');

await test('Employee cannot create request type (403)', async () => {
  const { status } = await req('POST', '/api/v1/request-types', {
    cookie: employeeCookie,
    body: { name: 'Blocked', approvalChainPreset: 'NONE', formTemplate: sampleFormTemplate },
  });
  return status === 403 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('Dispatcher can create request type', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const { status, json } = await req('POST', '/api/v1/request-types', {
    cookie: dispatcherCookie,
    body: {
      name: `Test Type ${Date.now()}`,
      description: 'Verify script temporary type',
      categoryId: accessCategoryId,
      approvalChainPreset: 'STANDARD',
      formTemplate: sampleFormTemplate,
    },
  });
  if (status !== 201 || json?.success !== true) return { pass: false, detail: `status ${status}` };
  createdTypeId = json.data?.id ?? null;
  return createdTypeId ? { pass: true } : { pass: false, detail: 'no id returned' };
});

await test('Template validation: rejects a doc with zero variables', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const { status, json } = await req('POST', '/api/v1/request-types', {
    cookie: dispatcherCookie,
    body: {
      name: `No Vars ${Date.now()}`, categoryId: accessCategoryId, approvalChainPreset: 'NONE',
      formTemplate: { type: 'doc', content: [{ type: 'paragraph' }] },
    },
  });
  return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}, body=${JSON.stringify(json)}` };
});

await test('Template validation: rejects duplicate variable names', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const dupDoc = {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'variable', attrs: { name: 'dup', label: 'A', type: 'text', owner: 'REQUESTER' } }] },
      { type: 'paragraph', content: [{ type: 'variable', attrs: { name: 'dup', label: 'B', type: 'text', owner: 'REQUESTER' } }] },
    ],
  };
  const { status, json } = await req('POST', '/api/v1/request-types', {
    cookie: dispatcherCookie,
    body: { name: `Dup ${Date.now()}`, categoryId: accessCategoryId, approvalChainPreset: 'NONE', formTemplate: dupDoc },
  });
  const hasFieldError = json?.error?.fields?.some((f) => /duplicate/i.test(f.message));
  return status === 400 && hasFieldError ? { pass: true } : { pass: false, detail: `status ${status}, body=${JSON.stringify(json)}` };
});

await test('Template validation: rejects a dropdown with no options', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const doc = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [
      { type: 'variable', attrs: { name: 'choice', label: 'Choice', type: 'dropdown', owner: 'REQUESTER' } },
    ] }],
  };
  const { status } = await req('POST', '/api/v1/request-types', {
    cookie: dispatcherCookie,
    body: { name: `NoOpts ${Date.now()}`, categoryId: accessCategoryId, approvalChainPreset: 'NONE', formTemplate: doc },
  });
  return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('Template validation: rejects an owner not present in the chosen chain preset', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const doc = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [
      { type: 'variable', attrs: { name: 'itField', label: 'IT field', type: 'text', owner: 'INFO_RESP_DICK' } },
    ] }],
  };
  // STANDARD's chain is [LINE_MANAGER, GENERAL_DIRECTOR] — INFO_RESP_DICK has no step here.
  const { status, json } = await req('POST', '/api/v1/request-types', {
    cookie: dispatcherCookie,
    body: { name: `BadOwner ${Date.now()}`, categoryId: accessCategoryId, approvalChainPreset: 'STANDARD', formTemplate: doc },
  });
  const hasFieldError = json?.error?.fields?.some((f) => /no step in the STANDARD chain/i.test(f.message));
  return status === 400 && hasFieldError ? { pass: true } : { pass: false, detail: `status ${status}, body=${JSON.stringify(json)}` };
});

await test('Template validation: rejects a manually-authored REQUESTER-owned signature field', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  // 6F5g made the employee's own signature fully automatic — a template can
  // no longer author one manually for the REQUESTER.
  const doc = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [
      { type: 'variable', attrs: { name: 'sig', label: 'Signature', type: 'signature', owner: 'REQUESTER' } },
    ] }],
  };
  const { status } = await req('POST', '/api/v1/request-types', {
    cookie: dispatcherCookie,
    body: { name: `SigReq ${Date.now()}`, categoryId: accessCategoryId, approvalChainPreset: 'NONE', formTemplate: doc },
  });
  return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('Dispatcher invalid body rejected (400)', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const { status } = await req('POST', '/api/v1/request-types', { cookie: dispatcherCookie, body: { name: 'x' } });
  return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

section('PATCH/DELETE /request-types/:id');

await test('Dispatcher can deactivate request type', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const { status, json } = await req('PATCH', `/api/v1/request-types/${createdTypeId}`, {
    cookie: dispatcherCookie, body: { isActive: false },
  });
  return status === 200 && json?.data?.isActive === false ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('Employee cannot see inactive type (404)', async () => {
  const { status } = await req('GET', `/api/v1/request-types/${createdTypeId}`, { cookie: employeeCookie });
  return status === 404 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('Dispatcher deactivate endpoint succeeds for request type', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const { status, json } = await req('DELETE', `/api/v1/request-types/${createdTypeId}`, { cookie: dispatcherCookie });
  return status === 200 && json?.success === true ? { pass: true } : { pass: false, detail: `status ${status}` };
});

// ─── Real pilot content — exact field names/owners confirmed against the
// live templates (see docs/sprint2-request-management.md 6F7i) ─────────────

const INTERNET_FORM = {
  subsidiary: 'DICK', site: 'Tunis', requestKind: 'new',
  fullName: 'Ahmed Ben Ali', service: 'Information Technology', seniority: '3 ans',
  motifs: 'Accès aux outils cloud pour le déploiement.',
  // LINE_MANAGER-owned — an employee submitting this should be silently
  // filtered out server-side (see the owner-filtering test below).
  accessHours: 'all_day',
};

const VPN_FORM = {
  subsidiary: 'DICK', site: 'Tunis', fullName: 'Ahmed Ben Ali', service: 'Information Technology',
  periodType: 'temporary', accessType: 'personalized',
  needs: 'Accès VPN pour supervision distante.', applications: 'ERP, messagerie interne.',
  // INFO_RESP_DICK-owned — should also be filtered out at employee-submit time.
  tokenSerial: 'SHOULD-NOT-PERSIST',
};

section('Signature requirement — approve/submit require a saved default');

let standardRequestId = null;

await test('Employee submits Accès Internet (STANDARD → 2 steps), manager-owned field filtered out', async () => {
  const { status, json } = await req('POST', '/api/v1/requests', {
    cookie: employeeCookie,
    body: { requestTypeId: internetTypeId, formData: INTERNET_FORM, submit: true },
  });
  if (status !== 201 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}` };
  const steps = json?.data?.approvalSteps ?? [];
  if (steps.length !== 2) return { pass: false, detail: `expected 2 steps, got ${steps.length}` };
  standardRequestId = json.data.id;
  // formData isn't returned on the create response — confirm via detail fetch.
  const detail = await req('GET', `/api/v1/requests/${standardRequestId}`, { cookie: employeeCookie });
  const filtered = detail.json?.data?.formData?.accessHours === undefined;
  return filtered ? { pass: true } : { pass: false, detail: `accessHours leaked through: ${detail.json?.data?.formData?.accessHours}` };
});

await test('Employee cannot approve their own request (NOT_CURRENT_APPROVER)', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${standardRequestId}/approve`, { cookie: employeeCookie, body: {} });
  return status === 403 && json?.error?.code === 'NOT_CURRENT_APPROVER'
    ? { pass: true } : { pass: false, detail: `status ${status}, code=${json?.error?.code}` };
});

await test('Manager approves step 1, sets their own owned field (accessHours) → advances to GD', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${standardRequestId}/approve`, {
    cookie: managerCookie,
    body: { comment: 'Approved by line manager', formData: { accessHours: 'morning', fullName: 'SHOULD-NOT-OVERRIDE' } },
  });
  if (status !== 200 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}` };
  const pending = (json?.data?.approvalSteps ?? []).find((s) => s.status === 'PENDING');
  if (pending?.stepType !== 'GENERAL_DIRECTOR') return { pass: false, detail: `expected GD pending, got ${pending?.stepType}` };
  const detail = await req('GET', `/api/v1/requests/${standardRequestId}`, { cookie: managerCookie });
  const fd = detail.json?.data?.formData ?? {};
  if (fd.accessHours !== 'morning') return { pass: false, detail: `manager-owned field didn't persist: ${fd.accessHours}` };
  if (fd.fullName !== 'Ahmed Ben Ali') return { pass: false, detail: `REQUESTER-owned field was overridden by approver: ${fd.fullName}` };
  return { pass: true };
});

await test('GD cannot approve before saving a signature (400 SIGNATURE_REQUIRED)', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${standardRequestId}/approve`, { cookie: gdCookie, body: {} });
  return status === 400 && json?.error?.code === 'SIGNATURE_REQUIRED'
    ? { pass: true } : { pass: false, detail: `status ${status}, code=${json?.error?.code}` };
});

await test('GD saves a default signature', async () => (await ensureSignature(gdCookie)) ? { pass: true } : { pass: false });

await test('GD approves step 2 → request fully APPROVED, auto-assigned', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${standardRequestId}/approve`, { cookie: gdCookie, body: {} });
  if (status !== 200 || json?.data?.status !== 'APPROVED') return { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}` };
  return json?.data?.assignee?.id ? { pass: true } : { pass: false, detail: 'expected auto-assignment on APPROVED' };
});

section('PDF endpoint — auth, status gate, bytes');

await test('Unauthenticated request is rejected (401)', async () => {
  const { status } = await req('GET', `/api/v1/requests/${standardRequestId}/pdf`, {});
  return status === 401 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('A non-participant (IT Head Dick — no step on this STANDARD chain) is denied (403)', async () => {
  const { status } = await req('GET', `/api/v1/requests/${standardRequestId}/pdf`, { cookie: itDickCookie });
  return status === 403 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('Approved request serves a real PDF (200, correct bytes)', async () => {
  const { status, res, buffer } = await req('GET', `/api/v1/requests/${standardRequestId}/pdf`, { cookie: employeeCookie, raw: true });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  const contentType = res.headers.get('content-type') ?? '';
  const header = buffer.slice(0, 5).toString('latin1');
  if (!contentType.includes('application/pdf')) return { pass: false, detail: `content-type=${contentType}` };
  return header === '%PDF-' ? { pass: true } : { pass: false, detail: `bad PDF header: ${header}` };
});

await test('A freshly-submitted (not yet approved) request has no PDF yet (404)', async () => {
  const { status, json } = await req('POST', '/api/v1/requests', {
    cookie: employeeCookie, body: { requestTypeId: internetTypeId, formData: INTERNET_FORM, submit: true },
  });
  const freshId = json?.data?.id;
  const { status: pdfStatus, json: pdfJson } = await req('GET', `/api/v1/requests/${freshId}/pdf`, { cookie: employeeCookie });
  return status === 201 && pdfStatus === 404 && pdfJson?.error?.code === 'PDF_NOT_AVAILABLE'
    ? { pass: true } : { pass: false, detail: `submit=${status}, pdf=${pdfStatus}` };
});

section('Approval workflow — reject');

let submittedRequestId = null;

await test('Employee submits a fresh request for reject test', async () => {
  const { status, json } = await req('POST', '/api/v1/requests', {
    cookie: employeeCookie, body: { requestTypeId: internetTypeId, formData: INTERNET_FORM, submit: true },
  });
  if (status !== 201 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}` };
  submittedRequestId = json.data.id;
  return { pass: true };
});

await test('Reject without comment rejected (400)', async () => {
  const { status } = await req('POST', `/api/v1/requests/${submittedRequestId}/reject`, { cookie: managerCookie, body: {} });
  return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('Manager rejects with comment → REJECTED', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${submittedRequestId}/reject`, {
    cookie: managerCookie, body: { comment: 'Insufficient justification' },
  });
  return status === 200 && json?.data?.status === 'REJECTED' ? { pass: true } : { pass: false, detail: `status ${status}` };
});

section('Approval workflow — EXTENDED chain (Accès VPN), full 4-step + templateVersion lock');

let vpnRequestId = null;

await test('Employee submits Accès VPN (EXTENDED → 4 steps), IT-owned field filtered out', async () => {
  const { status, json } = await req('POST', '/api/v1/requests', {
    cookie: employeeCookie, body: { requestTypeId: vpnTypeId, formData: VPN_FORM, submit: true },
  });
  if (status !== 201 || json?.data?.status !== 'SUBMITTED') return { pass: false, detail: `status ${status}` };
  const steps = json?.data?.approvalSteps ?? [];
  if (steps.length !== 4) return { pass: false, detail: `expected 4 steps, got ${steps.length}` };
  vpnRequestId = json.data.id;
  const detail = await req('GET', `/api/v1/requests/${vpnRequestId}`, { cookie: employeeCookie });
  const filtered = detail.json?.data?.formData?.tokenSerial === undefined;
  return filtered ? { pass: true } : { pass: false, detail: `tokenSerial leaked through: ${detail.json?.data?.formData?.tokenSerial}` };
});

await test('Manager approves VPN step 1 → GD step pending', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${vpnRequestId}/approve`, { cookie: managerCookie, body: {} });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  const pending = (json?.data?.approvalSteps ?? []).find((s) => s.status === 'PENDING');
  return pending?.stepType === 'GENERAL_DIRECTOR' ? { pass: true } : { pass: false, detail: `pending=${pending?.stepType}` };
});

await test('GD approves VPN step 2 (signature already saved) → IT Dick step pending', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${vpnRequestId}/approve`, { cookie: gdCookie, body: {} });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  const pending = (json?.data?.approvalSteps ?? []).find((s) => s.status === 'PENDING');
  return pending?.stepType === 'INFO_RESP_DICK' ? { pass: true } : { pass: false, detail: `pending=${pending?.stepType}` };
});

await test('IT Head Dick cannot approve before saving a signature (400 SIGNATURE_REQUIRED)', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${vpnRequestId}/approve`, { cookie: itDickCookie, body: {} });
  return status === 400 && json?.error?.code === 'SIGNATURE_REQUIRED'
    ? { pass: true } : { pass: false, detail: `status ${status}, code=${json?.error?.code}` };
});

await test('IT Head Dick saves a default signature', async () => (await ensureSignature(itDickCookie)) ? { pass: true } : { pass: false });

await test('IT Head Dick approves step 3, sets their own owned equipment fields → IT Head PGH pending', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${vpnRequestId}/approve`, {
    cookie: itDickCookie,
    body: { formData: { tokenSerial: 'TK-999001', deviceSerial: 'MDM-100200' } },
  });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  const pending = (json?.data?.approvalSteps ?? []).find((s) => s.status === 'PENDING');
  if (pending?.stepType !== 'INFO_RESP_PGH') return { pass: false, detail: `pending=${pending?.stepType}` };
  const detail = await req('GET', `/api/v1/requests/${vpnRequestId}`, { cookie: itDickCookie });
  const fd = detail.json?.data?.formData ?? {};
  return fd.tokenSerial === 'TK-999001' && fd.deviceSerial === 'MDM-100200'
    ? { pass: true } : { pass: false, detail: `IT-owned fields didn't persist: ${JSON.stringify(fd)}` };
});

await test('IT Head PGH cannot approve before saving a signature (400 SIGNATURE_REQUIRED)', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${vpnRequestId}/approve`, { cookie: itPghCookie, body: {} });
  return status === 400 && json?.error?.code === 'SIGNATURE_REQUIRED'
    ? { pass: true } : { pass: false, detail: `status ${status}, code=${json?.error?.code}` };
});

await test('IT Head PGH saves a default signature', async () => (await ensureSignature(itPghCookie)) ? { pass: true } : { pass: false });

await test('IT Head PGH approves final step → EXTENDED chain fully APPROVED', async () => {
  const { status, json } = await req('POST', `/api/v1/requests/${vpnRequestId}/approve`, { cookie: itPghCookie, body: {} });
  return status === 200 && json?.data?.status === 'APPROVED'
    ? { pass: true } : { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}` };
});

await test('templateVersion/snapshot lock: request keeps its original snapshot after the live type is edited', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const before = await req('GET', `/api/v1/requests/${vpnRequestId}`, { cookie: adminCookie });
  const originalVersion = before.json?.data?.templateVersion;
  const originalSnapshot = JSON.stringify(before.json?.data?.templateSnapshot);

  const typeBefore = await req('GET', `/api/v1/request-types/${vpnTypeId}`, { cookie: dispatcherCookie });
  const bump = await req('PATCH', `/api/v1/request-types/${vpnTypeId}`, {
    cookie: dispatcherCookie,
    body: { formTemplate: typeBefore.json?.data?.formTemplate },
  });
  if (bump.status !== 200) return { pass: false, detail: `type update failed: ${bump.status}` };
  const newTypeVersion = bump.json?.data?.templateVersion;

  const after = await req('GET', `/api/v1/requests/${vpnRequestId}`, { cookie: adminCookie });
  const stillOriginalVersion = after.json?.data?.templateVersion === originalVersion;
  const stillOriginalSnapshot = JSON.stringify(after.json?.data?.templateSnapshot) === originalSnapshot;

  if (newTypeVersion <= originalVersion) return { pass: false, detail: `live type version didn't bump: ${newTypeVersion}` };
  return stillOriginalVersion && stillOriginalSnapshot
    ? { pass: true }
    : { pass: false, detail: `request drifted: version ${after.json?.data?.templateVersion} (expected ${originalVersion})` };
});

section('Phase 5 routing & fulfillment');

let noneTypeId = null;
let noneApprovedId = null;

await test('Routing rule DICK/Tunis targets the logged IT admin', async () => {
  if (!hasDispatcherLogin || !adminId) return { pass: true };
  const { status } = await req('POST', '/api/v1/assignment-rules', {
    cookie: dispatcherCookie, body: { subsidiary: 'DICK', site: 'Tunis', assigneeUserId: adminId, isActive: true },
  });
  return status === 200 || status === 201 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('STANDARD (PC Portable) submit auto-assigns immediately from the matching rule', async () => {
  const form = {
    subsidiary: 'DICK', site: 'Tunis', service: 'Information Technology', fullName: 'Ahmed Ben Ali',
    marque: 'Dell', configuration: 'i7 / 16GB / 512SSD', accessoires: 'Sacoche',
    serialNumber: `SN-${Date.now()}`, usageType: 'fixed',
  };
  const { status, json } = await req('POST', '/api/v1/requests', {
    cookie: employeeCookie, body: { requestTypeId: pcTypeId, formData: form, submit: true },
  });
  if (status !== 201) return { pass: false, detail: `status ${status}` };
  const assignee = json?.data?.assignee?.id ?? null;
  return assignee ? { pass: true } : { pass: false, detail: 'expected an assignee on SUBMITTED (auto-assign at submit)' };
});

await test('Dispatcher creates a temporary NONE-preset type for the instant-approve test', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const { status, json } = await req('POST', '/api/v1/request-types', {
    cookie: dispatcherCookie,
    body: {
      name: `Instant Approve ${Date.now()}`, categoryId: accessCategoryId,
      approvalChainPreset: 'NONE', formTemplate: sampleFormTemplate,
    },
  });
  if (status !== 201) return { pass: false, detail: `status ${status}` };
  noneTypeId = json.data?.id ?? null;
  return noneTypeId ? { pass: true } : { pass: false, detail: 'no id returned' };
});

await test('NONE preset auto-approves and auto-assigns immediately for DICK/Tunis', async () => {
  if (!noneTypeId) return { pass: true };
  const { status, json } = await req('POST', '/api/v1/requests', {
    cookie: employeeCookie,
    body: { requestTypeId: noneTypeId, formData: { note: 'test', ack: true }, submit: true },
  });
  if (status !== 201 || json?.data?.status !== 'APPROVED') return { pass: false, detail: `status ${status}, requestStatus=${json?.data?.status}` };
  noneApprovedId = json?.data?.id;
  const assignee = json?.data?.assignee?.id ?? null;
  return assignee ? { pass: true } : { pass: false, detail: 'expected assignee on APPROVED NONE preset request' };
});

await test('NONE preset instant-approve also generated a PDF (eager trigger)', async () => {
  if (!noneApprovedId) return { pass: true };
  const { status, res, buffer } = await req('GET', `/api/v1/requests/${noneApprovedId}/pdf`, { cookie: employeeCookie, raw: true });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  const header = buffer.slice(0, 5).toString('latin1');
  return header === '%PDF-' ? { pass: true } : { pass: false, detail: `bad PDF header: ${header}` };
});

await test('Dispatcher deactivates the temporary NONE-preset type (cleanup)', async () => {
  if (!hasDispatcherLogin || !noneTypeId) return { pass: true };
  const { status } = await req('DELETE', `/api/v1/request-types/${noneTypeId}`, { cookie: dispatcherCookie });
  return status === 200 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('IT admin sees assigned approved requests', async () => {
  if (!noneApprovedId) return { pass: true };
  const { status, json } = await req('GET', '/api/v1/requests?status=APPROVED', { cookie: adminCookie });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  return (json?.data ?? []).some((r) => r.id === noneApprovedId) ? { pass: true } : { pass: false, detail: 'assigned approved request not visible to IT admin' };
});

await test('Dispatcher can view all non-draft requests', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const { status, json } = await req('GET', '/api/v1/requests?status=SUBMITTED', { cookie: dispatcherCookie });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  return Array.isArray(json?.data) ? { pass: true } : { pass: false, detail: 'expected data array' };
});

await test('Only dispatcher can assign request', async () => {
  if (!hasDispatcherLogin) return { pass: true };
  const itList = await req('GET', '/api/v1/users?role=IT_ADMINISTRATOR&limit=10', { cookie: adminCookie });
  const targetAdminId = itList.json?.data?.find((u) => u.username === 'admin.it')?.id;
  if (!targetAdminId) return { pass: false, detail: 'admin.it not found' };

  const denied = await req('PATCH', `/api/v1/requests/${standardRequestId}/assign`, { cookie: adminCookie, body: { assigneeUserId: targetAdminId } });
  if (denied.status !== 403) return { pass: false, detail: `non-dispatcher assign status ${denied.status}` };

  const allowed = await req('PATCH', `/api/v1/requests/${standardRequestId}/assign`, { cookie: dispatcherCookie, body: { assigneeUserId: targetAdminId } });
  return allowed.status === 200 ? { pass: true } : { pass: false, detail: `dispatcher assign status ${allowed.status}` };
});

section('Phase 5.3: sort & date filters');

await test('List requests accepts sortBy and sortOrder', async () => {
  const { status, json } = await req('GET', '/api/v1/requests?sortBy=submittedAt&sortOrder=asc&limit=5', { cookie: adminCookie });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  return Array.isArray(json?.data) ? { pass: true } : { pass: false, detail: 'expected data array' };
});

await test('List requests rejects invalid sortBy', async () => {
  const { status } = await req('GET', '/api/v1/requests?sortBy=invalidField', { cookie: adminCookie });
  return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
});

await test('List requests accepts submittedTo filter (aging preset direction)', async () => {
  const to = new Date(Date.now() - 48 * 3600000).toISOString();
  const { status, json } = await req('GET', `/api/v1/requests?submittedTo=${encodeURIComponent(to)}&limit=5`, { cookie: adminCookie });
  if (status !== 200) return { pass: false, detail: `status ${status}` };
  return Array.isArray(json?.data) ? { pass: true } : { pass: false, detail: 'expected data array' };
});

if (hasDispatcherLogin) {
  await test('Dispatcher list accepts subsidiary filter', async () => {
    const { status } = await req('GET', '/api/v1/requests?subsidiary=DICK&limit=5', { cookie: dispatcherCookie });
    return status === 200 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });
}

section('Employee routing guard');

await test('Employee without manager cannot submit (NO_MANAGER_ASSIGNED)', async () => {
  const meRes = await req('GET', '/api/v1/auth/me', { cookie: employeeCookie });
  const originalManagerId = meRes.json?.data?.user?.managerId ?? null;

  await req('PATCH', `/api/v1/users/${employeeId}/manager`, { cookie: adminCookie, body: { managerId: null } });

  const { status, json } = await req('POST', '/api/v1/requests', {
    cookie: employeeCookie, body: { requestTypeId: internetTypeId, formData: INTERNET_FORM, submit: true },
  });

  if (originalManagerId) {
    await req('PATCH', `/api/v1/users/${employeeId}/manager`, { cookie: adminCookie, body: { managerId: originalManagerId } });
  }

  const code = json?.error?.code;
  return status === 400 && code === 'NO_MANAGER_ASSIGNED' ? { pass: true } : { pass: false, detail: `status ${status}, code=${code}` };
});

section('Summary');

console.log(`\n${'─'.repeat(44)}`);
console.log(`  Passed: ${passCount}   Failed: ${failCount}`);
console.log(`${'─'.repeat(44)}\n`);

process.exit(failCount > 0 ? 1 : 0);
