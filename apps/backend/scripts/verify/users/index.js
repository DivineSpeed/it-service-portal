/**
 * IT Portal — User Management API Test Suite
 * Run: node --env-file=.env scripts/verify/users/index.js
 * Requires the backend server to be running on port 3000.
 *
 * Covers Sprint 1, Module 3 — User Management. Auth module tests live in
 * scripts/verify/api/.
 */

import { createHarness } from '../harness.js';
import { bootstrap } from './bootstrap.js';
import { runListAndGetTests } from './list-and-get.js';
import { runRoleAndStatusTests } from './role-and-status.js';
import { runForceLogoutAndAuditTests } from './force-logout-and-audit.js';
import { runSoftDeleteTests } from './soft-delete.js';
import { runStatsAndFiltersTests } from './stats-and-filters.js';
import { runManagerReassignmentTests } from './manager-reassignment.js';

export async function run() {
  const h = createHarness('http://localhost:3000');

  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║  User Management — API Test Suite        ║');
  console.log('╚══════════════════════════════════════════╝');

  const ctx = await bootstrap(h);
  await runListAndGetTests(h, ctx);
  await runRoleAndStatusTests(h, ctx);
  await runForceLogoutAndAuditTests(h, ctx);
  await runSoftDeleteTests(h, ctx);
  await runStatsAndFiltersTests(h, ctx);
  await runManagerReassignmentTests(h, ctx);

  return h.summary('Users suite');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { failCount } = await run();
  process.exit(failCount > 0 ? 1 : 0);
}
