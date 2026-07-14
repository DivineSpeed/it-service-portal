/**
 * IT Portal — Backend API Test Suite
 * Run: node --env-file=.env scripts/verify/api/index.js
 * Requires the backend server to be running on port 3000.
 */

import { createHarness } from '../harness.js';
import { runConnectivityAndVersioningTests } from './connectivity-and-versioning.js';
import { runValidationTests } from './validation.js';
import { bootstrap } from './bootstrap.js';
import { runEnvelopeAndCookieTests } from './envelope-and-cookies.js';
import { runCredentialsAndRateLimitTests } from './credentials-and-rate-limit.js';
import { runSecurityHeaderTests } from './security-headers.js';
import { runInactiveAccountGuardTests } from './inactive-account-guard.js';

export async function run() {
  const h = createHarness('http://localhost:3000');

  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║  IT Portal — Backend API Test Suite      ║');
  console.log('╚══════════════════════════════════════════╝');

  await runConnectivityAndVersioningTests(h);
  await runValidationTests(h);

  const ctx = await bootstrap(h);
  await runEnvelopeAndCookieTests(h, ctx);

  await runCredentialsAndRateLimitTests(h);
  await runSecurityHeaderTests(h);
  await runInactiveAccountGuardTests(h);

  return h.summary('API suite');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { failCount } = await run();
  process.exit(failCount > 0 ? 1 : 0);
}
