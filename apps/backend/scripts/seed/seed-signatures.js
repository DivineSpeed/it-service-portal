/**
 * seed-signatures.js — ensures every seeded account has a real signature,
 * via the real `POST /signatures` API (login as the user, upload a
 * deterministically-generated data URL) instead of writing directly to
 * object storage + `User.signatureImage` — same reason the rest of this
 * pipeline moved off direct-DB writes: it goes through the exact same
 * validation/storage code a real hand-drawn signature would.
 *
 * A real drawn signature (yours or a coworker's) is never touched — this
 * only ever fills in an account that has genuinely never signed anything.
 * Needed before seed-demo-requests.js, since the API rejects a submit/
 * approve/complete call from anyone without one.
 *
 * Requires: backend running on port 3000, and every account already exists
 * in the DB (run `npm run seed:all` on a fresh reset, which runs this in
 * sequence right after the LDAP login sweep that creates those DB rows).
 *
 * Run: node --env-file=.env scripts/seed/seed-signatures.js
 */

import prisma from '../../src/lib/storage/prisma.js';
import { CREDENTIALS } from './demo-credentials.js';
import { createSeedSignatureGenerator } from './generate-signature.js';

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

async function saveSignature(cookie, dataUrl) {
  const res = await fetch(`${BASE}/signatures`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body:    JSON.stringify({ dataUrl }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new Error(`POST /signatures failed: ${res.status} ${JSON.stringify(json)}`);
  }
}

async function main() {
  console.log('🖊  Ensuring every seeded account has a signature (via the real API)...\n');

  const generator = createSeedSignatureGenerator();
  let generated = 0;
  let skipped = 0;

  try {
    for (const username of Object.keys(CREDENTIALS)) {
      // eslint-disable-next-line no-await-in-loop
      const user = await prisma.user.findUnique({ where: { username }, select: { signatureImage: true } });
      if (!user) {
        console.log(`  ⚠  ${username} — no DB row yet (run npm run seed:all first), skipping`);
        continue;
      }
      if (user.signatureImage) {
        skipped += 1;
        continue;
      }

      // eslint-disable-next-line no-await-in-loop
      const cookie = await login(username);
      // eslint-disable-next-line no-await-in-loop
      const dataUrl = await generator.generateDataUrl(username);
      // eslint-disable-next-line no-await-in-loop
      await saveSignature(cookie, dataUrl);
      generated += 1;
      console.log(`  ✓ ${username}`);
    }
  } finally {
    await generator.close();
  }

  console.log(`\n✅  ${generated} signature(s) generated, ${skipped} already had one.`);
}

main()
  .catch((e) => { console.error('❌  Signature seeding failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
