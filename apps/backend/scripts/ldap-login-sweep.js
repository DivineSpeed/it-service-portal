/**
 * ldap-login-sweep.js — logs in as every seeded LDAP-backed account in turn
 * so each one's real LDAP profile (department/jobTitle/subsidiary/site/
 * fullName) gets synced into the DB via the normal login path
 * (auth.service.js's login()), instead of hand-maintaining a second copy of
 * LDAP content (e.g. French department names) directly in prisma/seed data.
 *
 * All 24 seeded accounts have real LDAP entries today (infra/ldap/seed.ldif)
 * with deterministic `Capitalized@123` passwords — this list is transcribed
 * directly from that file, not guessed. Re-run this any time seed.ldif's
 * content changes (translations, new fields, etc.) to bring the DB back in
 * sync without a fresh reseed/reset.
 *
 * Requires: backend running on port 3000, DISABLE_RATE_LIMIT=true in .env
 * (24 sequential logins would otherwise trip the login rate limiter).
 *
 * Run: node --env-file=.env scripts/ldap-login-sweep.js
 */

const BASE = 'http://localhost:3000/api/v1';

const ACCOUNTS = [
  { cin: '12345678', password: 'Employee@123' },   // ahmed.benali
  { cin: '87654321', password: 'Manager@123' },     // sana.chaabane
  { cin: '11223344', password: 'ITAdmin@123' },     // admin.it
  { cin: '15000004', password: 'Dispatcher@123' },  // dispatcher.it
  { cin: '15000001', password: 'Director@123' },    // gd.poulina
  { cin: '15000002', password: 'ItDick@123' },      // it.dick
  { cin: '15000003', password: 'ItPgh@123' },       // it.pgh
  { cin: '21000001', password: 'Fedi@123' },        // fedi.kammoun
  { cin: '21000002', password: 'Rym@123' },         // rym.belhaj
  { cin: '21000003', password: 'Anis@123' },        // anis.chaouch
  { cin: '21000004', password: 'Salma@123' },       // salma.trabelsi
  { cin: '22000001', password: 'Sami@123' },        // sami.cherif
  { cin: '22000002', password: 'Nadia@123' },       // nadia.ayari
  { cin: '22000003', password: 'Walid@123' },       // walid.krichen
  { cin: '22000004', password: 'Ines@123' },        // ines.ghariani
  { cin: '23000001', password: 'Youssef@123' },     // youssef.malek
  { cin: '23000002', password: 'Sabrine@123' },     // sabrine.aloui
  { cin: '23000003', password: 'Hamza@123' },       // hamza.bouzid
  { cin: '23000004', password: 'Emna@123' },        // emna.sfaxi
  { cin: '23000005', password: 'Aymen@123' },       // aymen.jendoubi
  { cin: '23000006', password: 'Mouna@123' },       // mouna.bahri
  { cin: '23000007', password: 'Chaker@123' },      // chaker.riahi
  { cin: '23000008', password: 'Rania@123' },       // rania.zouari
  { cin: '23000009', password: 'Bilel@123' },       // bilel.nasri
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
