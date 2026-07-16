/**
 * prisma/seed/index.js — Development database seeder.
 *
 * Phase 6.5 reset: wipes all Requests/ApprovalSteps/RequestAssignmentRules and
 * every User except the 7 core LDAP-backed test accounts, then reseeds a
 * roster spread across 3 subsidiaries (HX-1/HX-2/HX-3, abstract codes — no
 * real subsidiary/site names) × 6 sites (ST-1..ST-6). Safe to re-run: uses
 * upsert on CIN (idempotent) after the reset step.
 *
 * Run with:
 *   npm run seed
 *   npx prisma db seed
 *
 * Note: all 24 seeded users below have a matching LDAP entry (see
 * infra/ldap/seed.ldif, deterministic `Capitalized@123` passwords) and can
 * log in — LDAP coverage was expanded from the original 7 "core" accounts to
 * everyone in Phase 6.5b Wave 1. This seed only writes each user's initial
 * DB-side values (including `department`, in English) — logging in as a user
 * (see `npm run ldap:sweep`) syncs their real LDAP profile over these values,
 * same as any real login would.
 */

import { PrismaClient } from '@prisma/client';
import { REQUEST_CATEGORIES } from './request-categories.js';
import { REQUEST_TYPES } from './request-types.js';
import { seedDemoRequests } from './demo-requests.js';
import { ROOT_TEMPLATE_DOC } from './root-template.js';
import { createSeedSignatureGenerator, deterministicSignatureFilename } from './generate-signature.js';
import { putObject } from '../../src/lib/object-storage.js';

const prisma = new PrismaClient();

// ─── Helper ───────────────────────────────────────────────────────────────────

/** Returns a Date N days ago */
const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

// ─── Reset (Phase 6.5) ─────────────────────────────────────────────────────────
//
// Wipes every Request (cascades ApprovalStep), every RequestAssignmentRule,
// and the 2 leftover junk RequestType rows left behind by a prior
// verify-requests.js run. Users are handled separately and NOT wholesale
// deleted-and-recreated: only usernames that have genuinely fallen out of the
// USERS roster below get removed. Every user still in the roster is left
// alone here and simply upserted afterwards — deleting-then-recreating a
// still-current user would silently wipe fields the seed data doesn't own
// (e.g. `signatureImage`, set by the user through the app, not by this
// script) every single re-run, which is exactly the bug that bit us once
// already (Phase 6.5b) when a full reseed erased 17 real drawn signatures.

async function resetData(intendedUsernames) {
  console.log('🗑  Resetting requests, assignment rules, and stale users…');

  await prisma.request.deleteMany({});
  await prisma.requestAssignmentRule.deleteMany({});
  await prisma.requestType.deleteMany({
    where: { OR: [{ name: { startsWith: 'Test Type' } }, { name: { startsWith: 'Instant Approve' } }] },
  });

  const toRemove = await prisma.user.findMany({
    where:  { username: { notIn: intendedUsernames } },
    select: { id: true },
  });
  const ids = toRemove.map((u) => u.id);

  if (ids.length) {
    await prisma.auditLog.deleteMany({ where: { userId: { in: ids } } });
    await prisma.conversation.deleteMany({ where: { userId: { in: ids } } }); // cascades Message
    await prisma.article.deleteMany({ where: { authorId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }

  console.log(`   ✓  removed ${ids.length} stale users, all requests, all assignment rules`);
}

// ─── User definitions ─────────────────────────────────────────────────────────
//
// Two-pass approach:
//   Pass 1 — upsert every user WITHOUT managerId
//   Pass 2 — patch managerId using CIN lookups (avoids ordering issues)
//
// Subsidiary/site are abstract codes on purpose (no real names): 3
// subsidiaries HX-1/HX-2/HX-3 × 6 sites ST-1..ST-6 = 18 combinations, one
// RequestAssignmentRule per combo (see below).

const USERS = [
  // ── Core (LDAP-backed — see infra/ldap/seed.ldif) ───────────────────────────
  {
    cin: '11223344', username: 'admin.it',       fullName: 'Mohamed Trabelsi',
    email: 'admin.it@poulina.local',       department: 'Information Technology',
    subsidiary: 'HX-2',
    site: 'ST-2',
    jobTitle: 'IT Administrator',  role: ['IT_ADMINISTRATOR'], isActive: true,
    lastLoginAt: daysAgo(1),  createdAt: daysAgo(120),
    _managerCin: '15000002',
  },
  {
    cin: '87654321', username: 'sana.chaabane',  fullName: 'Sana Chaabane',
    email: 'sana.chaabane@poulina.local',  department: 'Information Technology',
    subsidiary: 'HX-2',
    site: 'ST-2',
    jobTitle: 'IT Manager',        role: ['MANAGER'],          isActive: true,
    lastLoginAt: daysAgo(2),  createdAt: daysAgo(115),
    _managerCin: '15000001',
  },
  {
    cin: '12345678', username: 'ahmed.benali',   fullName: 'Ahmed Ben Ali',
    email: 'ahmed.benali@poulina.local',   department: 'Information Technology',
    subsidiary: 'HX-1',
    site: 'ST-1',
    jobTitle: 'Software Developer', role: ['EMPLOYEE'],        isActive: true,
    lastLoginAt: daysAgo(3),  createdAt: daysAgo(110),
    _managerCin: '87654321',
  },

  // ── New IT admins (assignment-rule targets) ─────────────────────────────────
  {
    cin: '21000001', username: 'fedi.kammoun',  fullName: 'Fedi Kammoun',
    email: 'fedi.kammoun@poulina.local',  department: 'Information Technology',
    subsidiary: 'HX-1', site: 'ST-4',
    jobTitle: 'IT Administrator', role: ['IT_ADMINISTRATOR'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(30),
    _managerCin: '15000002',
  },
  {
    cin: '21000002', username: 'rym.belhaj',    fullName: 'Rym Belhaj',
    email: 'rym.belhaj@poulina.local',    department: 'Information Technology',
    subsidiary: 'HX-2', site: 'ST-3',
    jobTitle: 'IT Administrator', role: ['IT_ADMINISTRATOR'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(30),
    _managerCin: '15000002',
  },
  {
    cin: '21000003', username: 'anis.chaouch',  fullName: 'Anis Chaouch',
    email: 'anis.chaouch@poulina.local',  department: 'Information Technology',
    subsidiary: 'HX-2', site: 'ST-4',
    jobTitle: 'IT Administrator', role: ['IT_ADMINISTRATOR'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(30),
    _managerCin: '15000002',
  },
  {
    cin: '21000004', username: 'salma.trabelsi', fullName: 'Salma Trabelsi',
    email: 'salma.trabelsi@poulina.local', department: 'Information Technology',
    subsidiary: 'HX-3', site: 'ST-1',
    jobTitle: 'IT Administrator', role: ['IT_ADMINISTRATOR'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(30),
    _managerCin: '15000002',
  },

  // ── 3 department managers, all report to GD ─────────────────────────────────
  {
    cin: '22000001', username: 'sami.cherif',   fullName: 'Sami Chérif',
    email: 'sami.cherif@poulina.local',   department: 'Operations',
    subsidiary: 'HX-1', site: 'ST-5',
    jobTitle: 'Operations Manager', role: ['MANAGER'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(30),
    _managerCin: '15000001',
  },
  {
    cin: '22000002', username: 'nadia.ayari',   fullName: 'Nadia Ayari',
    email: 'nadia.ayari@poulina.local',   department: 'Finance',
    subsidiary: 'HX-2', site: 'ST-3',
    jobTitle: 'Finance Manager', role: ['MANAGER'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(30),
    _managerCin: '15000001',
  },
  // Demoted to regular employees (only 3 dept managers under GD) — reassigned
  // under Sami/Nadia below; their former reports move to Sana/Sami/Nadia too.
  {
    cin: '22000003', username: 'walid.krichen', fullName: 'Walid Krichen',
    email: 'walid.krichen@poulina.local', department: 'Human Resources',
    subsidiary: 'HX-2', site: 'ST-4',
    jobTitle: 'Senior HR Specialist', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(30),
    _managerCin: '22000001',
  },
  {
    cin: '22000004', username: 'ines.ghariani',  fullName: 'Inès Ghariani',
    email: 'ines.ghariani@poulina.local',  department: 'Logistics',
    subsidiary: 'HX-3', site: 'ST-1',
    jobTitle: 'Senior Logistics Analyst', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(30),
    _managerCin: '22000002',
  },

  // ── New employees ────────────────────────────────────────────────────────────
  {
    cin: '23000001', username: 'youssef.malek', fullName: 'Youssef Malek',
    email: 'youssef.malek@poulina.local', department: 'Information Technology',
    subsidiary: 'HX-1', site: 'ST-2',
    jobTitle: 'Support Technician', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(20),
    _managerCin: '87654321',
  },
  {
    cin: '23000002', username: 'sabrine.aloui', fullName: 'Sabrine Aloui',
    email: 'sabrine.aloui@poulina.local', department: 'Operations',
    subsidiary: 'HX-1', site: 'ST-4',
    jobTitle: 'Operations Analyst', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(20),
    _managerCin: '22000001',
  },
  {
    cin: '23000003', username: 'hamza.bouzid',  fullName: 'Hamza Bouzid',
    email: 'hamza.bouzid@poulina.local',  department: 'Operations',
    subsidiary: 'HX-1', site: 'ST-6',
    jobTitle: 'Operations Technician', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(20),
    _managerCin: '22000001',
  },
  {
    cin: '23000004', username: 'emna.sfaxi',    fullName: 'Emna Sfaxi',
    email: 'emna.sfaxi@poulina.local',    department: 'Finance',
    subsidiary: 'HX-2', site: 'ST-1',
    jobTitle: 'Accountant', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(20),
    _managerCin: '22000002',
  },
  {
    cin: '23000005', username: 'aymen.jendoubi', fullName: 'Aymen Jendoubi',
    email: 'aymen.jendoubi@poulina.local', department: 'Finance',
    subsidiary: 'HX-2', site: 'ST-2',
    jobTitle: 'Financial Analyst', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(20),
    _managerCin: '22000002',
  },
  {
    cin: '23000006', username: 'mouna.bahri',   fullName: 'Mouna Bahri',
    email: 'mouna.bahri@poulina.local',   department: 'Human Resources',
    subsidiary: 'HX-2', site: 'ST-5',
    jobTitle: 'HR Specialist', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(20),
    _managerCin: '87654321',
  },
  {
    cin: '23000007', username: 'chaker.riahi',  fullName: 'Chaker Riahi',
    email: 'chaker.riahi@poulina.local',  department: 'Human Resources',
    subsidiary: 'HX-2', site: 'ST-6',
    jobTitle: 'HR Officer', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(20),
    _managerCin: '87654321',
  },
  {
    cin: '23000008', username: 'rania.zouari',  fullName: 'Rania Zouari',
    email: 'rania.zouari@poulina.local',  department: 'Logistics',
    subsidiary: 'HX-3', site: 'ST-2',
    jobTitle: 'Logistics Coordinator', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(20),
    _managerCin: '22000001',
  },
  {
    cin: '23000009', username: 'bilel.nasri',   fullName: 'Bilel Nasri',
    email: 'bilel.nasri@poulina.local',   department: 'Logistics',
    subsidiary: 'HX-3', site: 'ST-3',
    jobTitle: 'Logistics Analyst', role: ['EMPLOYEE'], isActive: true,
    lastLoginAt: null, createdAt: daysAgo(20),
    _managerCin: '22000002',
  },

  // ── Sprint 2 — special approval-chain holders (mock AD titles, LDAP-backed) ──
  {
    cin: '15000001', username: 'gd.poulina',     fullName: 'Hichem Mansouri',
    email: 'gd.poulina@poulina.local',     department: 'Executive',
    subsidiary: 'HX-2',
    site: 'ST-2',
    jobTitle: 'General Director',  role: ['MANAGER'],          isActive: true,
    lastLoginAt: daysAgo(4),  createdAt: daysAgo(400),
    // No manager — GD is the top of the chart.
  },
  {
    cin: '15000002', username: 'it.dick',        fullName: 'Nadia Boussetta',
    email: 'it.dick@poulina.local',        department: 'Information Technology',
    subsidiary: 'HX-1',
    site: 'ST-1',
    // Dual-role: real line manager (per the org chart) + IT admin duties —
    // inherits the retired dispatcher's routing/catalog-management pages.
    jobTitle: 'Head of IT - Dick', role: ['IT_ADMINISTRATOR', 'MANAGER'], isActive: true,
    lastLoginAt: daysAgo(3),  createdAt: daysAgo(350),
    _managerCin: '15000003',
  },
  {
    cin: '15000003', username: 'it.pgh',         fullName: 'Fares Jebali',
    email: 'it.pgh@poulina.local',         department: 'Information Technology',
    subsidiary: 'HX-2',
    site: 'ST-2',
    // Dual-role: real line manager (per the org chart) + IT admin duties —
    // inherits the retired dispatcher's routing/catalog-management pages.
    jobTitle: 'Head of IT - PGH',  role: ['IT_ADMINISTRATOR', 'MANAGER'], isActive: true,
    lastLoginAt: daysAgo(6),  createdAt: daysAgo(340),
    // No manager — Head of IT-PGH has no line manager either.
  },
  {
    cin: '15000004', username: 'dispatcher.it',   fullName: 'Amira Ben Youssef',
    email: 'dispatcher.it@poulina.local',   department: 'Information Technology',
    subsidiary: 'HX-2',
    site: 'ST-2',
    // Dispatcher retired as a jobTitle-gated concept — an ordinary IT admin now.
    jobTitle: 'IT Administrator', role: ['IT_ADMINISTRATOR'], isActive: true,
    lastLoginAt: daysAgo(2), createdAt: daysAgo(200),
    _managerCin: '15000002',
  },
];

// ─── Main seed ────────────────────────────────────────────────────────────────

async function main() {
  await resetData(USERS.map((u) => u.username));

  console.log('🌱  Seeding users…');

  // Pass 1: upsert all users without manager relationships
  for (const u of USERS) {
    const { _managerCin, ...data } = u;
    await prisma.user.upsert({
      where:  { cin: data.cin },
      update: {
        fullName:   data.fullName,
        email:      data.email,
        department: data.department,
        subsidiary: data.subsidiary ?? null,
        site:       data.site ?? null,
        jobTitle:   data.jobTitle,
        role:       data.role,
        isActive:   data.isActive,
      },
      create: {
        cin:        data.cin,
        username:   data.username,
        fullName:   data.fullName,
        email:      data.email,
        department: data.department,
        subsidiary: data.subsidiary ?? null,
        site:       data.site ?? null,
        jobTitle:   data.jobTitle,
        role:       data.role,
        isActive:   data.isActive,
        lastLoginAt:data.lastLoginAt ?? null,
        createdAt:  data.createdAt,
      },
    });
  }

  console.log(`   ✓  ${USERS.length} users upserted`);

  // Pass 2: assign managers by resolving CINs → IDs. Runs for every user (not
  // just ones with a manager) so a user whose _managerCin was *removed*
  // (e.g. org-chart change) gets managerId explicitly cleared to null rather
  // than keeping a stale value from a previous seed run.
  let managersAssigned = 0;

  for (const u of USERS) {
    const target = await prisma.user.findUnique({ where: { cin: u.cin }, select: { id: true } });
    if (!target) continue;

    let managerId = null;
    if (u._managerCin) {
      const manager = await prisma.user.findUnique({ where: { cin: u._managerCin }, select: { id: true } });
      managerId = manager?.id ?? null;
    }

    await prisma.user.update({ where: { id: target.id }, data: { managerId } });
    if (managerId) managersAssigned += 1;
  }

  console.log(`   ✓  ${managersAssigned} manager relationships assigned`);

  // ── Signatures ───────────────────────────────────────────────────────────────
  // Every seeded user gets a real, distinct signature — not just the ones
  // referenced by demo-requests.js's demo fixtures. A real drawn signature
  // (yours or a coworker's) is never touched; this only ever fills in an
  // account that has genuinely never signed anything.
  console.log('   → Ensuring every user has a signature…');

  const signatureGenerator = createSeedSignatureGenerator();
  let signaturesGenerated = 0;
  try {
    for (const u of USERS) {
      const existing = await prisma.user.findUnique({
        where:  { cin: u.cin },
        select: { id: true, username: true, signatureImage: true },
      });
      if (!existing || existing.signatureImage) continue;

      const filename = deterministicSignatureFilename(existing.username);
      const buffer = await signatureGenerator.generate(existing.username);
      await putObject(`signatures/${filename}`, buffer, 'image/png');
      await prisma.user.update({
        where: { id: existing.id },
        data:  { signatureImage: `/api/v1/signatures/${filename}` },
      });
      signaturesGenerated += 1;
    }
  } finally {
    await signatureGenerator.close();
  }

  console.log(`   ✓  ${signaturesGenerated} signature(s) generated (everyone else already had one)`);

  // ── Request assignment rules (Phase 5) ──────────────────────────────────────
  console.log('   → Seeding request assignment rules…');

  const [adminIt, fediKammoun, rymBelhaj, anisChaouch, salmaTrabelsi] = await Promise.all([
    prisma.user.findUnique({ where: { username: 'admin.it' },       select: { id: true } }),
    prisma.user.findUnique({ where: { username: 'fedi.kammoun' },   select: { id: true } }),
    prisma.user.findUnique({ where: { username: 'rym.belhaj' },     select: { id: true } }),
    prisma.user.findUnique({ where: { username: 'anis.chaouch' },   select: { id: true } }),
    prisma.user.findUnique({ where: { username: 'salma.trabelsi' }, select: { id: true } }),
  ]);

  const SITES = ['ST-1', 'ST-2', 'ST-3', 'ST-4', 'ST-5', 'ST-6'];
  // HX-3/ST-3 deliberately has no rule — bilel.nasri (HX-3/ST-3) submits one of
  // the demo requests below, so it lands genuinely unassigned (real
  // resolveAssigneeId() behavior, not a hand-set null).
  const RULE_OWNERS = [
    { subsidiary: 'HX-1', sites: SITES.slice(0, 3), assigneeUserId: adminIt?.id },
    { subsidiary: 'HX-1', sites: SITES.slice(3, 6), assigneeUserId: fediKammoun?.id },
    { subsidiary: 'HX-2', sites: SITES.slice(0, 3), assigneeUserId: rymBelhaj?.id },
    { subsidiary: 'HX-2', sites: SITES.slice(3, 6), assigneeUserId: anisChaouch?.id },
    { subsidiary: 'HX-3', sites: SITES.filter((s) => s !== 'ST-3'), assigneeUserId: salmaTrabelsi?.id },
  ];

  const RULES = RULE_OWNERS
    .flatMap((o) => o.sites.map((site) => ({ subsidiary: o.subsidiary, site, assigneeUserId: o.assigneeUserId })))
    .filter((r) => r.assigneeUserId);

  for (const r of RULES) {
    await prisma.requestAssignmentRule.upsert({
      where:  { subsidiary_site: { subsidiary: r.subsidiary, site: r.site } },
      update: { assigneeUserId: r.assigneeUserId, isActive: true },
      create: { subsidiary: r.subsidiary, site: r.site, assigneeUserId: r.assigneeUserId, isActive: true },
    });
  }

  console.log(`   ✓  ${RULES.length} request assignment rules upserted`);

  // ── Request categories + types (Sprint 2) ────────────────────────────────────
  console.log('   → Seeding request categories…');

  const categoryBySlug = {};

  for (const cat of REQUEST_CATEGORIES) {
    const { id, slug, ...rest } = cat;
    const saved = await prisma.requestCategory.upsert({
      where:  { slug },
      update: {
        name:        rest.name,
        description: rest.description,
        sortOrder:   rest.sortOrder,
        isActive:    true,
      },
      create: {
        id,
        slug,
        name:        rest.name,
        description: rest.description,
        sortOrder:   rest.sortOrder,
        isActive:    true,
      },
    });
    categoryBySlug[slug] = saved.id;
  }

  console.log(`   ✓  ${REQUEST_CATEGORIES.length} request categories upserted`);
  console.log('   → Seeding request types…');

  for (const rt of REQUEST_TYPES) {
    const { categorySlug, sortOrder, ...typeData } = rt;
    const categoryId = categoryBySlug[categorySlug];
    if (!categoryId) {
      throw new Error(`Unknown category slug "${categorySlug}" for type "${rt.name}"`);
    }

    const existing = await prisma.requestType.findFirst({ where: { name: rt.name } });
    if (existing) {
      await prisma.requestType.update({
        where: { id: existing.id },
        data:  {
          description:         typeData.description,
          approvalChainPreset: typeData.approvalChainPreset,
          formTemplate:        typeData.formTemplate,
          categoryId,
          sortOrder,
          isActive:            typeData.isActive ?? true,
        },
      });
    } else {
      await prisma.requestType.create({
        data: { ...typeData, categoryId, sortOrder },
      });
    }
  }

  console.log(`   ✓  ${REQUEST_TYPES.length} request types upserted`);

  console.log('   → Seeding demo requests (lifecycle QA)…');
  const demoCount = await seedDemoRequests(prisma);
  console.log(`   ✓  ${demoCount} demo requests upserted`);

  // Create-only — once an admin edits the live root template via the UI,
  // re-running the seed must never clobber it.
  console.log('   → Seeding root template (create-only, never overwritten)…');
  await prisma.rootTemplate.upsert({
    where:  { id: 'root' },
    update: {},
    create: { id: 'root', content: ROOT_TEMPLATE_DOC },
  });
  console.log('   ✓  root template ensured');

  console.log('✅  Seed complete.');
}

main()
  .catch((e) => { console.error('❌  Seed failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
