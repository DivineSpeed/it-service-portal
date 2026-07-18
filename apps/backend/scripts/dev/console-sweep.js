/**
 * console-sweep.js — drives the real frontend as a few representative
 * accounts and collects browser-console warnings/errors/uncaught exceptions
 * across each role's key pages, so a regression here doesn't rely on someone
 * happening to have devtools open during manual testing.
 *
 * Four accounts, chosen to cover every distinct nav shape rather than all 24
 * seeded accounts:
 *   - Employee            — the plain self-service nav.
 *   - Manager              — adds Approvals/History/My Team.
 *   - Regular IT Admin      — Admin nav minus catalog/routing management
 *     (no Approvals/History either, since admin.it has no direct reports).
 *   - Dual-role AdminManager — the superset: catalog management, global
 *     queue, assignment rules, PLUS Approvals/History/My Team (holds
 *     MANAGER too) — a materially different nav from the regular admin's,
 *     not just "admin with extra buttons."
 *
 * Purely read-only navigation/clicking — nothing here submits a form,
 * approves/rejects anything, or mutates data, so no throwaway-account
 * concern and no cleanup needed.
 *
 * Requires: backend running (port 3000) AND the frontend dev server running
 * (FRONTEND_URL, default http://localhost:5173) — this drives the real
 * built UI, not just the API.
 *
 * Run: node --env-file=.env scripts/dev/console-sweep.js
 */

import puppeteer from 'puppeteer';

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ─── Generic in-page interactions, reused across roles ──────────────────────

/** Click the first list row's detail action (works for both a whole-row
 * onRow handler and a per-row "view" icon button), then close whatever
 * opened so it doesn't leak into the next page visit. */
async function openFirstDetail(page) {
  const row = await page.$('.ant-table-tbody tr');
  if (row) {
    await row.click().catch(() => {});
    await sleep(500);
  }
  const stillClosed = !(await page.$('.ant-drawer-open, .ant-modal-wrap'));
  if (stillClosed) {
    const viewBtn = await page.$('.ant-table-tbody tr .adt__icon-btn');
    if (viewBtn) {
      await viewBtn.click().catch(() => {});
      await sleep(700);
    }
  }
  const closeBtn = await page.$('.ant-drawer-close, .ant-modal-close');
  if (closeBtn) await closeBtn.click().catch(() => {});
  await sleep(300);
}

/** Category → type → fill-form drill-down (both steps reuse `.req-catalog__card`). */
function newRequestFlow(startPath) {
  return async (page) => {
    await page.goto(`${FRONTEND_URL}${startPath}`, { waitUntil: 'networkidle0' });
    await sleep(600);
    const categoryCard = await page.$('.req-catalog__card');
    if (!categoryCard) return;
    await categoryCard.click();
    await sleep(700);
    const typeCard = await page.$('.req-catalog__card');
    if (!typeCard) return;
    await typeCard.click();
    await sleep(1000); // TipTap live-preview render
  };
}

/** Catalog → first category → first type's read-only editor (dual-role only). */
async function catalogTypeFlow(page) {
  await page.goto(`${FRONTEND_URL}/admin/request-catalog`, { waitUntil: 'networkidle0' });
  await sleep(600);
  const categoryCard = await page.$('.req-catalog__card');
  if (!categoryCard) return;
  await categoryCard.click();
  await sleep(700);
  const viewBtn = await page.$('.ant-table-tbody tr .adt__icon-btn');
  if (!viewBtn) return;
  await viewBtn.click();
  await sleep(1000);
}

// ─── Roles ────────────────────────────────────────────────────────────────────

const ROLES = [
  {
    label: 'Employee (ahmed.benali)',
    cin: '12345678',
    password: 'Employee@123',
    pages: [
      { label: 'My Requests',    path: '/employee/requests',     afterLoad: openFirstDetail },
      { label: 'My Workstation', path: '/employee/workstation' },
      { label: 'My Access',      path: '/employee/access' },
      { label: 'Knowledge Base', path: '/employee/knowledge' },
      { label: 'Notifications', path: '/employee/notifications' },
      { label: 'New Request flow (category → type → fill)', path: '/employee/requests/new', afterLoad: newRequestFlow('/employee/requests/new') },
    ],
  },
  {
    label: 'Manager (sana.chaabane)',
    cin: '87654321',
    password: 'Manager@123',
    pages: [
      { label: 'My Requests',    path: '/manager/requests',   afterLoad: openFirstDetail },
      { label: 'Approvals',      path: '/manager/approvals',  afterLoad: openFirstDetail },
      { label: 'History',        path: '/manager/history',    afterLoad: openFirstDetail },
      { label: 'My Team',        path: '/manager/team' },
      { label: 'My Workstation', path: '/manager/workstation' },
      { label: 'My Access',      path: '/manager/access' },
      { label: 'Knowledge Base', path: '/manager/knowledge' },
      { label: 'Notifications', path: '/manager/notifications' },
      { label: 'New Request flow (category → type → fill)', path: '/manager/requests/new', afterLoad: newRequestFlow('/manager/requests/new') },
    ],
  },
  {
    label: 'Regular IT Admin (admin.it)',
    cin: '11223344',
    password: 'ITAdmin@123',
    pages: [
      { label: 'Dashboard',   path: '/admin/dashboard' },
      { label: 'Users',       path: '/admin/users' },
      { label: 'My Requests', path: '/admin/my-requests', afterLoad: openFirstDetail },
      { label: 'Requests (assigned-only queue)', path: '/admin/requests', afterLoad: openFirstDetail },
      { label: 'Workstations', path: '/admin/workstations' },
      { label: 'Access',       path: '/admin/access' },
      { label: 'Knowledge Base', path: '/admin/knowledge' },
      { label: 'Notifications', path: '/admin/notifications' },
    ],
  },
  {
    label: 'Dual-role AdminManager (it.dick)',
    cin: '15000002',
    password: 'ItDick@123',
    pages: [
      { label: 'Dashboard',   path: '/admin/dashboard' },
      { label: 'Users',       path: '/admin/users' },
      { label: 'My Requests', path: '/admin/my-requests', afterLoad: openFirstDetail },
      { label: 'Approvals',   path: '/admin/approvals',   afterLoad: openFirstDetail },
      { label: 'History',     path: '/admin/history',     afterLoad: openFirstDetail },
      { label: 'My Team',     path: '/admin/team' },
      { label: 'Requests Queue (global)', path: '/admin/requests', afterLoad: openFirstDetail },
      { label: 'Assignment Rules', path: '/admin/assignment-rules' },
      { label: 'Request Catalog',  path: '/admin/request-catalog' },
      { label: 'Approval Presets', path: '/admin/request-catalog/approval-presets' },
      { label: 'Root Template Editor', path: '/admin/request-catalog/root-template' },
      { label: 'Workstations', path: '/admin/workstations' },
      { label: 'Access',       path: '/admin/access' },
      { label: 'Knowledge Base', path: '/admin/knowledge' },
      { label: 'Notifications', path: '/admin/notifications' },
      { label: 'Request Type editor (existing type, read-only)', path: '/admin/request-catalog', afterLoad: catalogTypeFlow },
    ],
  },
];

// ─── Sweep ────────────────────────────────────────────────────────────────────

async function loginAs(page, { cin, password }) {
  await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle0' });
  await page.type('input[autocomplete="username"]', cin);
  await page.type('input[autocomplete="current-password"]', password);
  await Promise.all([
    page.click('button[type="submit"]'),
    page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
  ]);
}

async function sweepRole(browser, role) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });

  const findings = [];
  let current = role.label;

  page.on('console', (msg) => {
    const type = msg.type();
    if (type !== 'warning' && type !== 'error') return;
    findings.push({ page: current, type, text: msg.text() });
  });
  page.on('pageerror', (err) => {
    findings.push({ page: current, type: 'pageerror', text: err.message });
  });

  await loginAs(page, role);

  for (const entry of role.pages) {
    current = entry.label;
    try {
      // eslint-disable-next-line no-await-in-loop
      await page.goto(`${FRONTEND_URL}${entry.path}`, { waitUntil: 'networkidle0' });
      // eslint-disable-next-line no-await-in-loop
      await sleep(500);
      if (entry.afterLoad) {
        // eslint-disable-next-line no-await-in-loop
        await entry.afterLoad(page);
      }
    } catch (err) {
      findings.push({ page: entry.label, type: 'navigation-error', text: err.message });
    }
  }

  await page.close();
  return findings;
}

console.log(`--- Browser console sweep — ${ROLES.length} roles, ${FRONTEND_URL} ---\n`);

const browser = await puppeteer.launch({ headless: true });
const allFindings = [];

for (const role of ROLES) {
  console.log(`Sweeping as ${role.label}...`);
  // eslint-disable-next-line no-await-in-loop
  const findings = await sweepRole(browser, role);
  allFindings.push({ role: role.label, findings });
}

await browser.close();

console.log(`\n${'─'.repeat(60)}`);
console.log('Report — grouped by role, then page');
console.log('─'.repeat(60));

let totalIssues = 0;

for (const { role, findings } of allFindings) {
  if (findings.length === 0) {
    console.log(`\n${role}\n  ✓ no warnings/errors across any visited page`);
    continue;
  }

  console.log(`\n${role}`);
  const byPage = new Map();
  for (const f of findings) {
    if (!byPage.has(f.page)) byPage.set(f.page, []);
    byPage.get(f.page).push(f);
  }

  for (const [pageLabel, entries] of byPage) {
    console.log(`  ${pageLabel}`);
    // Dedup identical messages, count occurrences.
    const counts = new Map();
    for (const e of entries) {
      const key = `${e.type}: ${e.text}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    for (const [key, count] of counts) {
      totalIssues += count;
      console.log(`    ✗ ${key}${count > 1 ? ` (×${count})` : ''}`);
    }
  }
}

console.log(`\n${'─'.repeat(60)}`);
console.log(`Total: ${totalIssues} console warning/error/exception occurrence(s) across ${ROLES.length} roles`);
console.log('─'.repeat(60));

process.exit(0);
