/**
 * seed-catalog.js — request categories, request types, and assignment rules,
 * all created via the real API (login as an AdminManager, real POST/PATCH
 * calls) instead of direct Prisma writes — same reason demo requests moved
 * off direct-DB writes: a request TYPE especially benefits, since
 * `POST /request-types` runs the real `validateTemplateDoc()` — hand-authored
 * TipTap content that would silently drift into something the real editor
 * rejects now gets caught at seed time instead of only when an admin
 * happens to open it.
 *
 * "Engagement tablette" is deliberately NOT seeded here — it's still in its
 * old pre-6B flat `{fields:[...]}` shape (Arabic/RTL content, deferred
 * indefinitely), which the real create schema's TipTap-doc validation would
 * reject outright. It stayed seedable only because the old direct-Prisma
 * write bypassed that validation entirely.
 *
 * The root template singleton is NOT seeded here either — `PUT /root-template`
 * calls a plain Prisma `update` (not upsert), so the very first row has no
 * real-API path to come into existence at all. That one small piece stays a
 * direct, create-only Prisma write in scripts/seed/index.js (unchanged).
 *
 * Requires: backend running on port 3000, and every account already exists
 * (run `npm run seed:all` on a fresh reset, which runs this in sequence
 * right after the LDAP login sweep that creates those DB rows).
 *
 * Run: node --env-file=.env scripts/seed/seed-catalog.js
 */

import { CREDENTIALS } from './demo-credentials.js';
import { REQUEST_CATEGORIES } from './request-categories.js';
import { REQUEST_TYPES } from './request-types.js';

const BASE = 'http://localhost:3000/api/v1';

async function login(username) {
  const { cin, password } = CREDENTIALS[username];
  const res = await fetch(`${BASE}/auth/login`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ cin, password }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new Error(`login failed for ${username}: ${res.status} ${JSON.stringify(json)}`);
  }
  return (res.headers.get('set-cookie') ?? '').split(';')[0];
}

async function call(method, path, cookie, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body:    body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = null; }
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(json)}`);
  return json.data;
}

async function main() {
  console.log('📚  Seeding request categories/types/assignment rules via the real API...\n');

  const cookie = await login('it.dick'); // dual-role AdminManager — catalog/routing management gate

  // ── Categories ──────────────────────────────────────────────────────────
  const existingCategories = await call('GET', '/request-categories?includeInactive=true', cookie);
  const categoryBySlug = Object.fromEntries(existingCategories.map((c) => [c.slug, c]));

  for (const cat of REQUEST_CATEGORIES) {
    const { id: _id, slug, ...rest } = cat;
    const existing = categoryBySlug[slug];
    if (existing) {
      const updated = await call('PATCH', `/request-categories/${existing.id}`, cookie, { ...rest, isActive: true });
      categoryBySlug[slug] = updated;
    } else {
      const created = await call('POST', '/request-categories', cookie, { slug, ...rest, isActive: true });
      categoryBySlug[slug] = created;
    }
  }
  console.log(`  ✓ ${REQUEST_CATEGORIES.length} categories upserted`);

  // ── Types (skips the still-flat-shape "Engagement tablette" — see header) ─
  const activeTypes = REQUEST_TYPES.filter((rt) => rt.formTemplate?.type === 'doc');
  const skipped = REQUEST_TYPES.length - activeTypes.length;

  const existingTypes = await call('GET', '/request-types?includeInactive=true', cookie);
  const typeByName = Object.fromEntries(existingTypes.map((t) => [t.name, t]));

  for (const rt of activeTypes) {
    const { categorySlug, ...typeData } = rt;
    const categoryId = categoryBySlug[categorySlug]?.id;
    if (!categoryId) throw new Error(`Unknown category slug "${categorySlug}" for type "${rt.name}"`);

    const body = { ...typeData, categoryId };
    const existing = typeByName[rt.name];
    if (existing) {
      await call('PATCH', `/request-types/${existing.id}`, cookie, body);
    } else {
      await call('POST', '/request-types', cookie, body);
    }
  }
  console.log(`  ✓ ${activeTypes.length} request types upserted (${skipped} skipped — see header)`);

  // ── Assignment rules ─────────────────────────────────────────────────────
  // Real user ids resolved by username via the admin-only users list — the
  // AdminManager cookie above already has the access this needs.
  const usersRes = await call('GET', '/users?limit=100', cookie);
  const idByUsername = Object.fromEntries(usersRes.map((u) => [u.username, u.id]));

  // Real (subsidiary, site) combinations only — transcribed directly from
  // infra/ldap/seed.ldif, not a generic ST-1..6 assumption. The three
  // subsidiaries genuinely don't share the same site range (confirmed
  // against the real seed data, not guessed): HX-1 has no ST-3, HX-3 only
  // goes up to ST-3 (no ST-4/5/6). A rule for a combination no real user
  // occupies isn't harmful — it simply never matches — but it's confusing
  // clutter on the Assignment Rules page, so every rule below corresponds to
  // a site that's actually real for that subsidiary.
  //
  // HX-3/ST-3 deliberately has no rule — bilel.nasri (HX-3/ST-3) submits a
  // demo request that lands genuinely unassigned (real resolveAssigneeId()
  // behavior, not a hand-set null). HX-1/ST-5 is carved out of fedi.kammoun's
  // range for karim.sassi — a disposable admin used by the demo's
  // "auto-unassigned via role change" scenario (see seed-demo-requests.js);
  // his rule is expected to vanish once that scenario demotes him. ST-5 is
  // deliberately the one HX-1 site no other demo employee submits from
  // (sami.cherif is there, but as a MANAGER, not one of the routed-request
  // employees) — demoting karim then only ever unassigns that one dedicated
  // request, not anyone else's unrelated scenario at the same site.
  const RULE_OWNERS = [
    { subsidiary: 'HX-1', sites: ['ST-1', 'ST-2'],                 assigneeUsername: 'admin.it' },
    { subsidiary: 'HX-1', sites: ['ST-4', 'ST-6'],                 assigneeUsername: 'fedi.kammoun' },
    { subsidiary: 'HX-1', sites: ['ST-5'],                         assigneeUsername: 'karim.sassi' },
    { subsidiary: 'HX-2', sites: ['ST-1', 'ST-2', 'ST-3'],         assigneeUsername: 'rym.belhaj' },
    { subsidiary: 'HX-2', sites: ['ST-4', 'ST-5', 'ST-6'],         assigneeUsername: 'anis.chaouch' },
    { subsidiary: 'HX-3', sites: ['ST-1', 'ST-2'],                 assigneeUsername: 'salma.trabelsi' },
  ];

  const RULES = RULE_OWNERS
    .flatMap((o) => o.sites.map((site) => ({ subsidiary: o.subsidiary, site, assigneeUserId: idByUsername[o.assigneeUsername] })))
    .filter((r) => r.assigneeUserId);

  for (const r of RULES) {
    await call('POST', '/assignment-rules', cookie, r); // upsert-by-(subsidiary, site) under the hood
  }
  console.log(`  ✓ ${RULES.length} assignment rules upserted`);

  console.log('\n✅  Catalog seeding complete.');
}

main().catch((e) => { console.error('❌  Catalog seeding failed:', e); process.exit(1); });
