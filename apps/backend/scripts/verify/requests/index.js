/**
 * IT Portal — Requests / Request-Types API Test Suite (Phase 6B–6G)
 * Run: node --env-file=.env scripts/verify/requests/index.js
 * Requires the backend server to be running on port 3000.
 *
 * Exercises the real, currently-active pilot content (seeded via scripts/seed):
 * "Accès Internet" (STANDARD), "Accès VPN" (EXTENDED), "PC Portable"
 * (STANDARD) — all built on the RootTemplate letterhead.
 *
 * Split into one file per logical section (see this directory) — each
 * exports a `run*Tests(h, ctx)` sharing the harness `h` and the mutable
 * `ctx` (cookies/ids) built by bootstrap.js.
 */

import { createHarness } from '../harness.js';
import { bootstrap } from './bootstrap.js';
import { runCatalogTests } from './catalog.js';
import { runTypeManagementTests } from './type-management.js';
import { runStandardChainTests } from './standard-chain.js';
import { runRejectWorkflowTests } from './reject-workflow.js';
import { runExtendedChainTests } from './extended-chain.js';
import { runRoutingFulfillmentTests } from './routing-fulfillment.js';
import { runCompletionOutcomeTests } from './completion-outcome.js';
import { runListFilterTests } from './list-filters.js';
import { runEmployeeGuardTests } from './employee-guard.js';
import { runApproverConfigTests } from './approver-config.js';
import { runManagerSelfAndApproveTests } from './manager-self-and-approve.js';
import { cleanup } from './cleanup.js';

export async function run() {
  const h = createHarness('http://localhost:3000');

  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║  Requests API — Types, Chains, PDF        ║');
  console.log('╚══════════════════════════════════════════╝');

  const ctx = await bootstrap(h);
  await runCatalogTests(h, ctx);
  await runTypeManagementTests(h, ctx);
  await runStandardChainTests(h, ctx);
  await runRejectWorkflowTests(h, ctx);
  await runExtendedChainTests(h, ctx);
  await runRoutingFulfillmentTests(h, ctx);
  await runCompletionOutcomeTests(h, ctx);
  await runListFilterTests(h, ctx);
  await runEmployeeGuardTests(h, ctx);
  await runApproverConfigTests(h, ctx);
  await runManagerSelfAndApproveTests(h, ctx);

  h.section('Cleanup — restore mutated shared-account state');
  await cleanup(ctx);

  h.section('Summary');
  return h.summary('Requests suite');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { failCount } = await run();
  process.exit(failCount > 0 ? 1 : 0);
}
