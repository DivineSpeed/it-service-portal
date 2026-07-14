/**
 * all.js — runs every verify suite (api, users, requests) in one process,
 * aggregating pass/fail across all of them.
 *
 * Requires the backend server running on port 3000, and DISABLE_RATE_LIMIT=true
 * in .env — combined, these suites log in as far more accounts than the
 * login rate limiter allows within its window.
 */

import { run as runApiSuite } from './api/index.js';
import { run as runUsersSuite } from './users/index.js';
import { run as runRequestsSuite } from './requests/index.js';

const SUITES = [
  { label: 'api', run: runApiSuite },
  { label: 'users', run: runUsersSuite },
  { label: 'requests', run: runRequestsSuite },
];

console.log('\n╔══════════════════════════════════════════╗');
console.log('║  Running full verify suite                ║');
console.log('╚══════════════════════════════════════════╝');

const results = [];
for (const { label, run } of SUITES) {
  console.log(`\n${'═'.repeat(50)}`);
  console.log(`  ${label}`);
  console.log('═'.repeat(50));
  // eslint-disable-next-line no-await-in-loop
  const { passCount, failCount } = await run();
  results.push({ label, passCount, failCount });
}

console.log('\n╔══════════════════════════════════════════╗');
console.log('║  Overall summary                          ║');
console.log('╚══════════════════════════════════════════╝');
let totalPass = 0;
let totalFail = 0;
for (const { label, passCount, failCount } of results) {
  totalPass += passCount;
  totalFail += failCount;
  console.log(`  ${failCount > 0 ? '❌' : '✅'} ${label}: ${passCount} passed, ${failCount} failed`);
}
console.log(`\n  Total: ${totalPass} passed, ${totalFail} failed\n`);

process.exit(totalFail > 0 ? 1 : 0);
