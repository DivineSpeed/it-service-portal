/** catalog.js — GET /request-categories and GET /request-types coverage. */

export async function runCatalogTests(h, ctx) {
  const { test, section, req } = h;

  section('GET /request-categories — catalog');

  await test('Employee sees categories with nested types', async () => {
    const { status, json } = await req('GET', '/api/v1/request-categories?includeTypes=true', { cookie: ctx.employeeCookie });
    if (status !== 200 || json?.success !== true) return { pass: false, detail: `status ${status}` };
    const categories = json.data ?? [];
    if (categories.length < 3) return { pass: false, detail: `expected ≥3 categories, got ${categories.length}` };
    const access = categories.find((c) => c.slug === 'access');
    if (!access?.requestTypes?.length) return { pass: false, detail: 'access category should include types' };
    ctx.accessCategoryId = access.id;
    return { pass: true };
  });

  await test('Filter types by categorySlug=access', async () => {
    const { status, json } = await req('GET', '/api/v1/request-types?categorySlug=access', { cookie: ctx.employeeCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const types = json.data ?? [];
    if (types.length < 2) return { pass: false, detail: `expected ≥2 access types (Internet+VPN), got ${types.length}` };
    const allAccess = types.every((t) => t.category?.slug === 'access');
    return allAccess ? { pass: true } : { pass: false, detail: 'not all types in access category' };
  });

  section('GET /request-types — list & detail');

  await test('Resolve the 3 real pilot types', async () => {
    const { json } = await req('GET', '/api/v1/request-types', { cookie: ctx.employeeCookie });
    const types = json?.data ?? [];
    ctx.internetTypeId = types.find((t) => t.name === 'Accès Internet')?.id ?? null;
    ctx.vpnTypeId = types.find((t) => t.name === 'Accès VPN')?.id ?? null;
    ctx.pcTypeId = types.find((t) => t.name === 'PC Portable')?.id ?? null;
    const allFound = ctx.internetTypeId && ctx.vpnTypeId && ctx.pcTypeId;
    return allFound ? { pass: true } : { pass: false, detail: `internet=${ctx.internetTypeId} vpn=${ctx.vpnTypeId} pc=${ctx.pcTypeId}` };
  });

  await test('Employee list excludes formTemplate', async () => {
    const { json } = await req('GET', '/api/v1/request-types', { cookie: ctx.employeeCookie });
    const hasTemplate = (json?.data ?? []).some((t) => t.formTemplate !== undefined);
    return hasTemplate ? { pass: false, detail: 'formTemplate should not be on list' } : { pass: true };
  });

  await test('Employee can fetch type detail with TipTap formTemplate', async () => {
    const { status, json } = await req('GET', `/api/v1/request-types/${ctx.internetTypeId}`, { cookie: ctx.employeeCookie });
    if (status !== 200) return { pass: false, detail: `status ${status}` };
    const type = json?.data;
    return type?.formTemplate?.type === 'doc' && type.formTemplate.content?.length
      ? { pass: true }
      : { pass: false, detail: 'missing TipTap formTemplate (type:"doc" + content[])' };
  });

  await test('Unknown id returns 404', async () => {
    const { status } = await req('GET', '/api/v1/request-types/00000000-0000-0000-0000-000000000099', { cookie: ctx.employeeCookie });
    return status === 404 ? { pass: true } : { pass: false, detail: `status ${status}` };
  });
}
