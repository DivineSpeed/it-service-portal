/**
 * scripts/seed/index.js — Development database seeder.
 *
 * This script's job has shrunk to almost nothing on purpose: Users,
 * signatures, request categories/types, and assignment rules all moved to
 * real-API-driven scripts (see the pipeline below) — the same "goes through
 * the real code path" philosophy scripts/seed/seed-demo-requests.js already
 * established, now applied everywhere it structurally can be.
 *
 * What's left here has no real-API equivalent:
 *   - The destructive reset (wipe requests/rules/junk test-type rows) — a
 *     genuine "clean slate for dynamic data" operation, not something an
 *     admin-facing endpoint does or should do.
 *   - The root template singleton's very first row — `PUT /root-template`
 *     calls a plain Prisma `update` (never upsert), so there is no way for
 *     that row to come into existence via the API at all. This create-only
 *     bootstrap (never overwrites an existing row, so an admin's live edit
 *     via the UI is never clobbered by a re-run) is the one piece that has
 *     to stay a direct Prisma write.
 *
 * Full pipeline, in order (see each script's own header for why):
 *   1. npm run db:reset        — full migrate reset (wipes everything)
 *   2. npm run seed            — this script: reset step + root template bootstrap
 *   3. (start the backend server)
 *   4. npm run ldap:sweep      — bootstraps every User row from real LDAP logins
 *   5. npm run seed:signatures — ensures every account has a signature (real API)
 *   6. npm run seed:catalog    — categories/types/assignment rules (real API)
 *   7. npm run seed:demo       — demo request scenarios (real API)
 */

import { PrismaClient } from '@prisma/client';
import { ROOT_TEMPLATE_DOC } from './root-template.js';

const prisma = new PrismaClient();

async function resetData() {
  console.log('🗑  Resetting requests, assignment rules, and stale test-type rows…');

  await prisma.request.deleteMany({});
  await prisma.requestAssignmentRule.deleteMany({});
  await prisma.requestType.deleteMany({
    where: { OR: [{ name: { startsWith: 'Test Type' } }, { name: { startsWith: 'Instant Approve' } }] },
  });

  console.log('   ✓  reset complete (Users/signatures/categories/types/rules are untouched here — see pipeline above)');
}

async function main() {
  await resetData();

  // Create-only — once an admin edits the live root template via the UI,
  // re-running this must never clobber it, and there's no real-API path for
  // this singleton row's very first creation (see header).
  console.log('🌱  Seeding root template (create-only, never overwritten)…');
  await prisma.rootTemplate.upsert({
    where:  { id: 'root' },
    update: {},
    create: { id: 'root', content: ROOT_TEMPLATE_DOC },
  });
  console.log('   ✓  root template ensured');

  console.log('\n✅  Seed complete.');
  console.log('   → Next: start the backend server, then run in order:');
  console.log('     npm run ldap:sweep  (bootstraps every user from real LDAP logins)');
  console.log('     npm run seed:signatures');
  console.log('     npm run seed:catalog');
  console.log('     npm run seed:demo');
}

main()
  .catch((e) => { console.error('❌  Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
