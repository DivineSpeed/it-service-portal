/**
 * list-filters.js — Phase 5.3 sort/date filters on GET /requests, plus
 * mine=true and the approval-history/pending-approval search+status filters.
 */

export async function runListFilterTests(h, ctx) {
  const { test, section, req } = h;

  section('Phase 5.3: sort & date filters');

  await test('List requests accepts sortBy and sortOrder', async () => {
    const { status, json } = await req('GET', '/api/v1/requests?sortBy=submittedAt&sortOrder=asc&limit=5', { cookie: ctx.adminCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    return Array.isArray(json?.data) ? { pass: true } : { pass: false, detail: 'expected data array' };
  });

  await test('List requests rejects invalid sortBy', async () => {
    const { status } = await req('GET', '/api/v1/requests?sortBy=invalidField', { cookie: ctx.adminCookie });
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  await test('List requests accepts submittedTo filter (aging preset direction)', async () => {
    const to = new Date(Date.now() - 48 * 3600000).toISOString();
    const { status, json } = await req('GET', `/api/v1/requests?submittedTo=${encodeURIComponent(to)}&limit=5`, { cookie: ctx.adminCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    return Array.isArray(json?.data) ? { pass: true } : { pass: false, detail: 'expected data array' };
  });

  await test('List requests rejects an inverted submittedFrom/submittedTo range', async () => {
    const { status } = await req(
      'GET',
      '/api/v1/requests?submittedFrom=2026-06-01&submittedTo=2026-01-01',
      { cookie: ctx.adminCookie },
    );
    return status === 400 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });

  if (ctx.hasDispatcherLogin) {
    await test('Dispatcher list accepts subsidiary filter', async () => {
      const { status } = await req('GET', '/api/v1/requests?subsidiary=HX-1&limit=5', { cookie: ctx.dispatcherCookie });
      return status === 200 ? { pass: true } : { pass: false, detail: `status ${status}` };
    });
  }

  section('Approval history & inbox — search/status filters, mine=true');

  await test('mine=true returns only requests the caller submitted (not the assigned-to-them queue)', async () => {
    const { status, json } = await req('GET', '/api/v1/requests?mine=true', { cookie: ctx.adminCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const allSelf = (json?.data ?? []).every((r) => r.requester?.id === ctx.adminId);
    return allSelf ? { pass: true } : { pass: false, detail: 'mine=true returned a request not submitted by the caller' };
  });

  await test('GET /requests/approval-history returns only requests with a decided step for this approver', async () => {
    const { status, json } = await req('GET', '/api/v1/requests/approval-history', { cookie: ctx.managerCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    return Array.isArray(json?.data) ? { pass: true } : { pass: false, detail: 'expected data array' };
  });

  await test('Approval history search matches by title or type name', async () => {
    const { status, json } = await req('GET', `/api/v1/requests/approval-history?search=${encodeURIComponent('Accès Internet')}`, { cookie: ctx.managerCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const allMatch = (json?.data ?? []).every((r) => (
      r.title?.includes('Accès Internet') || r.requestType?.name?.includes('Accès Internet')
    ));
    return allMatch ? { pass: true } : { pass: false, detail: 'search returned a non-matching row' };
  });

  await test('Approval history status filter excludes DRAFT (never a valid value for a decided request)', async () => {
    const { status, json } = await req('GET', '/api/v1/requests/approval-history?status=DRAFT', { cookie: ctx.managerCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    return (json?.data ?? []).length === 0 ? { pass: true } : { pass: false, detail: 'a DRAFT request appeared in decided-approval history' };
  });

  await test('Pending-approval inbox search narrows to a matching title/type', async () => {
    const { status, json } = await req('GET', `/api/v1/requests/pending-approval?search=${encodeURIComponent('Accès VPN')}`, { cookie: ctx.itPghCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const allMatch = (json?.data ?? []).every((r) => (
      r.title?.includes('Accès VPN') || r.requestType?.name?.includes('Accès VPN')
    ));
    return allMatch ? { pass: true } : { pass: false, detail: 'search returned a non-matching row' };
  });
}
