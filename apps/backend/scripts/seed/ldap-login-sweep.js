/**
 * ldap-login-sweep.js — logs in as every seeded LDAP-backed account in turn
 * so each one's real LDAP profile (department/jobTitle/subsidiary/site/
 * fullName) gets synced into the DB via the normal login path
 * (auth.service.js's login()), instead of hand-maintaining a second copy of
 * LDAP content (e.g. French department names) directly in scripts/seed data.
 *
 * All 25 seeded accounts have real LDAP entries today (infra/ldap/seed.ldif)
 * with deterministic `Capitalized@123` passwords — this list is transcribed
 * directly from that file, not guessed. Re-run this any time seed.ldif's
 * content changes (translations, new fields, etc.) to bring the DB back in
 * sync without a fresh reseed/reset.
 *
 * Order matters on a fresh DB: `managerId` is resolved from LDAP's
 * `manager:` DN by looking up that manager's *already-existing* DB row
 * (auth.service.js's `login()` — "null if manager hasn't logged in yet"),
 * and since manager assignment only ever syncs on a user's first-ever login
 * (bootstrap-only, N11a), a manager who logs in AFTER their report gets
 * permanently stuck at a null managerId — there's no second chance to fix
 * it later. This list is topologically ordered (every manager appears
 * before anyone who reports to them) specifically to avoid that trap —
 * don't reorder it without re-checking the org chart in seed.ldif.
 *
 * Requires: backend running on port 3000, DISABLE_RATE_LIMIT=true in .env
 * (25 sequential logins would otherwise trip the login rate limiter).
 *
 * Run: node --env-file=.env scripts/seed/ldap-login-sweep.js
 */

const BASE = 'http://localhost:3000/api/v1';

const ACCOUNTS = [
  // ── Level 0 — no manager ────────────────────────────────────────────────
  { cin: '15000001', password: 'Director@123' },    // gd.poulina
  { cin: '15000003', password: 'ItPgh@123' },       // it.pgh
  // ── Level 1 — report to a level-0 account ───────────────────────────────
  { cin: '15000002', password: 'ItDick@123' },      // it.dick        → it.pgh
  { cin: '87654321', password: 'Manager@123' },     // sana.chaabane  → gd.poulina
  { cin: '22000001', password: 'Sami@123' },        // sami.cherif    → gd.poulina
  { cin: '22000002', password: 'Nadia@123' },       // nadia.ayari    → gd.poulina
  // ── Level 2 — report to a level-1 account (order among these doesn't matter) ─
  { cin: '11223344', password: 'ITAdmin@123' },     // admin.it       → it.dick
  { cin: '15000004', password: 'Amira@123' },       // amira.benyoussef → it.dick
  { cin: '21000001', password: 'Fedi@123' },        // fedi.kammoun   → it.dick
  { cin: '21000002', password: 'Rym@123' },         // rym.belhaj     → it.dick
  { cin: '21000003', password: 'Anis@123' },        // anis.chaouch   → it.dick
  { cin: '21000004', password: 'Salma@123' },       // salma.trabelsi → it.dick
  { cin: '21000005', password: 'Karim@123' },       // karim.sassi    → it.dick (disposable demo admin)
  { cin: '12345678', password: 'Employee@123' },    // ahmed.benali   → sana.chaabane
  { cin: '23000001', password: 'Youssef@123' },     // youssef.malek  → sana.chaabane
  { cin: '23000006', password: 'Mouna@123' },       // mouna.bahri    → sana.chaabane
  { cin: '23000007', password: 'Chaker@123' },      // chaker.riahi   → sana.chaabane
  { cin: '22000003', password: 'Walid@123' },       // walid.krichen  → sami.cherif
  { cin: '23000002', password: 'Sabrine@123' },     // sabrine.aloui  → sami.cherif
  { cin: '23000003', password: 'Hamza@123' },       // hamza.bouzid   → sami.cherif
  { cin: '23000008', password: 'Rania@123' },       // rania.zouari   → sami.cherif
  { cin: '22000004', password: 'Ines@123' },        // ines.ghariani  → nadia.ayari
  { cin: '23000004', password: 'Emna@123' },        // emna.sfaxi     → nadia.ayari
  { cin: '23000005', password: 'Aymen@123' },       // aymen.jendoubi → nadia.ayari
  { cin: '23000009', password: 'Bilel@123' },       // bilel.nasri    → nadia.ayari
];

async function loginOne({ cin, password }) {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cin, password }),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

console.log(`--- LDAP login sweep — ${ACCOUNTS.length} accounts ---\n`);

let ok = 0;
let failed = 0;

for (const account of ACCOUNTS) {
  // eslint-disable-next-line no-await-in-loop
  const { status, json } = await loginOne(account);
  const user = json?.data?.user;

  if (status === 200 && user) {
    ok += 1;
    console.log(`  ✓ ${user.username?.padEnd(16) ?? account.cin} department="${user.department}" jobTitle="${user.jobTitle}"`);
  } else {
    failed += 1;
    console.error(`  ✗ cin=${account.cin} failed (status ${status}): ${json?.error?.message ?? 'unknown error'}`);
  }
}

console.log(`\n--- Done — ${ok} succeeded, ${failed} failed ---`);
if (failed > 0) process.exit(1);
