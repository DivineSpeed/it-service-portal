/**
 * prisma/seed.js — Development database seeder.
 *
 * Creates ~22 realistic mock users spread across Poulina Group Holding
 * departments. Safe to re-run: uses upsert on CIN (idempotent).
 *
 * Run with:
 *   npm run seed
 *   npx prisma db seed
 *
 * Note: seeded users have no LDAP entry, so they cannot log in.
 * They exist purely for admin-portal testing (grouping, bulk actions, stats).
 */

import { PrismaClient } from '@prisma/client';
import { REQUEST_CATEGORIES } from './seed-request-categories.js';
import { REQUEST_TYPES } from './seed-request-types.js';
import { seedDemoRequests } from './seed-requests.js';
import { ROOT_TEMPLATE_DOC } from './seed-root-template.js';

const prisma = new PrismaClient();

// ─── Helper ───────────────────────────────────────────────────────────────────

/** Returns a Date N days ago */
const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

// ─── User definitions ─────────────────────────────────────────────────────────
//
// Two-pass approach:
//   Pass 1 — upsert every user WITHOUT managerId
//   Pass 2 — patch managerId using CIN lookups (avoids ordering issues)
//
// CINs 10000000–10000003 = the 3 existing LDAP users (kept in sync)

const USERS = [
  // ── Information Technology ──────────────────────────────────────────────────
  {
    cin: '11223344', username: 'admin.it',       fullName: 'Mohamed Trabelsi',
    email: 'admin.it@poulina.local',       department: 'Information Technology',
    subsidiary: 'PGH',
    site: 'HQ',
    jobTitle: 'IT Administrator',  role: 'IT_ADMINISTRATOR', isActive: true,
    lastLoginAt: daysAgo(1),  createdAt: daysAgo(120),
  },
  {
    cin: '87654321', username: 'sana.chaabane',  fullName: 'Sana Chaabane',
    email: 'sana.chaabane@poulina.local',  department: 'Information Technology',
    subsidiary: 'PGH',
    site: 'HQ',
    jobTitle: 'IT Manager',        role: 'MANAGER',          isActive: true,
    lastLoginAt: daysAgo(2),  createdAt: daysAgo(115),
    _managerCin: '11223344',
  },
  {
    cin: '12345678', username: 'ahmed.benali',   fullName: 'Ahmed Ben Ali',
    email: 'ahmed.benali@poulina.local',   department: 'Information Technology',
    subsidiary: 'DICK',
    site: 'Tunis',
    jobTitle: 'Software Developer', role: 'EMPLOYEE',        isActive: true,
    lastLoginAt: daysAgo(3),  createdAt: daysAgo(110),
    _managerCin: '87654321',
  },
  {
    cin: '20000001', username: 'rim.trabelsi',   fullName: 'Rim Trabelsi',
    email: 'rim.trabelsi@poulina.local',   department: 'Information Technology',
    subsidiary: 'DICK',
    site: 'Tunis',
    jobTitle: 'Systems Engineer',  role: 'EMPLOYEE',         isActive: true,
    lastLoginAt: null,            createdAt: daysAgo(5),   // added this week
    _managerCin: '87654321',
  },

  // ── Finance ─────────────────────────────────────────────────────────────────
  {
    cin: '30000001', username: 'leila.hamdi',    fullName: 'Leila Hamdi',
    email: 'leila.hamdi@poulina.local',    department: 'Finance',
    jobTitle: 'Finance Manager',   role: 'MANAGER',          isActive: true,
    lastLoginAt: daysAgo(10), createdAt: daysAgo(200),
  },
  {
    cin: '30000002', username: 'karim.bouaziz',  fullName: 'Karim Bouaziz',
    email: 'karim.bouaziz@poulina.local',  department: 'Finance',
    subsidiary: 'PGH',
    site: 'Tunis',
    jobTitle: 'Financial Analyst', role: 'EMPLOYEE',         isActive: true,
    lastLoginAt: daysAgo(7),  createdAt: daysAgo(180),
    _managerCin: '30000001',
  },
  {
    cin: '30000003', username: 'nour.ferchichi', fullName: 'Nour Ferchichi',
    email: 'nour.ferchichi@poulina.local',  department: 'Finance',
    jobTitle: 'Accountant',        role: 'EMPLOYEE',         isActive: true,
    lastLoginAt: null,            createdAt: daysAgo(4),   // added this week
    _managerCin: '30000001',
  },
  {
    cin: '30000004', username: 'yasmine.jemaa',  fullName: 'Yasmine Jemaa',
    email: 'yasmine.jemaa@poulina.local',  department: 'Finance',
    jobTitle: 'Budget Controller', role: 'EMPLOYEE',         isActive: false, // inactive
    lastLoginAt: daysAgo(60), createdAt: daysAgo(160),
    _managerCin: '30000001',
  },

  // ── Human Resources ──────────────────────────────────────────────────────────
  {
    cin: '40000001', username: 'rania.mzoughi',  fullName: 'Rania Mzoughi',
    email: 'rania.mzoughi@poulina.local',  department: 'Human Resources',
    jobTitle: 'HR Manager',        role: 'MANAGER',          isActive: true,
    lastLoginAt: daysAgo(5),  createdAt: daysAgo(220),
  },
  {
    cin: '40000002', username: 'tarek.boughzala', fullName: 'Tarek Boughzala',
    email: 'tarek.boughzala@poulina.local', department: 'Human Resources',
    jobTitle: 'HR Specialist',     role: 'EMPLOYEE',         isActive: true,
    lastLoginAt: daysAgo(8),  createdAt: daysAgo(200),
    _managerCin: '40000001',
  },
  {
    cin: '40000003', username: 'ines.khelifi',   fullName: 'Inès Khelifi',
    email: 'ines.khelifi@poulina.local',   department: 'Human Resources',
    jobTitle: 'Recruitment Officer', role: 'EMPLOYEE',       isActive: true,
    lastLoginAt: null,            createdAt: daysAgo(2),   // added this week
    _managerCin: '40000001',
  },

  // ── Operations ───────────────────────────────────────────────────────────────
  {
    cin: '50000001', username: 'sami.gharbi',    fullName: 'Sami Gharbi',
    email: 'sami.gharbi@poulina.local',    department: 'Operations',
    jobTitle: 'Operations Manager', role: 'MANAGER',         isActive: true,
    lastLoginAt: daysAgo(15), createdAt: daysAgo(300),
  },
  {
    cin: '50000002', username: 'anis.selmi',     fullName: 'Anis Selmi',
    email: 'anis.selmi@poulina.local',     department: 'Operations',
    jobTitle: 'Operations Analyst', role: 'EMPLOYEE',        isActive: true,
    lastLoginAt: daysAgo(20), createdAt: daysAgo(250),
    _managerCin: '50000001',
  },
  {
    cin: '50000003', username: 'wafa.dridi',     fullName: 'Wafa Dridi',
    email: 'wafa.dridi@poulina.local',     department: 'Operations',
    jobTitle: 'Logistics Coordinator', role: 'EMPLOYEE',     isActive: false, // inactive
    lastLoginAt: daysAgo(90), createdAt: daysAgo(280),
    _managerCin: '50000001',
  },
  {
    cin: '50000004', username: 'malek.soussi',   fullName: 'Malek Soussi',
    email: 'malek.soussi@poulina.local',   department: 'Operations',
    jobTitle: 'Supply Chain Analyst', role: 'EMPLOYEE',      isActive: true,
    lastLoginAt: null,            createdAt: daysAgo(6),   // added this week
    _managerCin: '50000001',
  },

  // ── Legal ────────────────────────────────────────────────────────────────────
  {
    cin: '60000001', username: 'donia.rekik',    fullName: 'Donia Rekik',
    email: 'donia.rekik@poulina.local',    department: 'Legal',
    jobTitle: 'Legal Counsel',     role: 'EMPLOYEE',         isActive: true,
    lastLoginAt: daysAgo(12), createdAt: daysAgo(140),
  },
  {
    cin: '60000002', username: 'mehdi.toumi',    fullName: 'Mehdi Toumi',
    email: 'mehdi.toumi@poulina.local',    department: 'Legal',
    jobTitle: 'Compliance Officer', role: 'EMPLOYEE',        isActive: true,
    lastLoginAt: daysAgo(25), createdAt: daysAgo(130),
  },

  // ── Procurement ──────────────────────────────────────────────────────────────
  {
    cin: '70000001', username: 'faten.khalfallah', fullName: 'Faten Khalfallah',
    email: 'faten.khalfallah@poulina.local', department: 'Procurement',
    jobTitle: 'Procurement Manager', role: 'MANAGER',        isActive: true,
    lastLoginAt: daysAgo(9),  createdAt: daysAgo(190),
  },
  {
    cin: '70000002', username: 'bilel.arfaoui',  fullName: 'Bilel Arfaoui',
    email: 'bilel.arfaoui@poulina.local',  department: 'Procurement',
    jobTitle: 'Purchasing Officer', role: 'EMPLOYEE',        isActive: true,
    lastLoginAt: daysAgo(14), createdAt: daysAgo(170),
    _managerCin: '70000001',
  },

  // ── Marketing & Communications ───────────────────────────────────────────────
  {
    cin: '80000001', username: 'sara.benhassen', fullName: 'Sara Benhassen',
    email: 'sara.benhassen@poulina.local', department: 'Marketing & Communications',
    jobTitle: 'Marketing Specialist', role: 'EMPLOYEE',      isActive: true,
    lastLoginAt: daysAgo(18), createdAt: daysAgo(155),
  },
  {
    cin: '80000002', username: 'zied.mabrouk',   fullName: 'Zied Mabrouk',
    email: 'zied.mabrouk@poulina.local',   department: 'Marketing & Communications',
    jobTitle: 'Digital Communications Officer', role: 'EMPLOYEE', isActive: true,
    lastLoginAt: null,            createdAt: daysAgo(3),   // added this week
  },

  // ── Internal Audit ───────────────────────────────────────────────────────────
  {
    cin: '90000001', username: 'hanen.ghariani',  fullName: 'Hanen Ghariani',
    email: 'hanen.ghariani@poulina.local',  department: 'Internal Audit',
    jobTitle: 'Senior Auditor',    role: 'EMPLOYEE',         isActive: true,
    lastLoginAt: daysAgo(22), createdAt: daysAgo(210),
  },
  {
    cin: '90000002', username: 'omar.boussema',  fullName: 'Omar Boussema',
    email: 'omar.boussema@poulina.local',  department: 'Internal Audit',
    jobTitle: 'Internal Auditor',  role: 'EMPLOYEE',         isActive: false, // inactive
    lastLoginAt: daysAgo(45), createdAt: daysAgo(200),
  },

  // ── Sprint 2 — special approval-chain holders (mock AD titles) ───────────────
  {
    cin: '15000001', username: 'gd.poulina',     fullName: 'Hichem Mansouri',
    email: 'gd.poulina@poulina.local',     department: 'Executive',
    subsidiary: 'PGH',
    site: 'HQ',
    jobTitle: 'General Director',  role: 'MANAGER',          isActive: true,
    lastLoginAt: daysAgo(4),  createdAt: daysAgo(400),
    _managerCin: '11223344',
  },
  {
    cin: '15000002', username: 'it.dick',        fullName: 'Nadia Boussetta',
    email: 'it.dick@poulina.local',        department: 'Information Technology',
    subsidiary: 'DICK',
    site: 'Tunis',
    jobTitle: 'Head of IT - Dick', role: 'IT_ADMINISTRATOR', isActive: true,
    lastLoginAt: daysAgo(3),  createdAt: daysAgo(350),
    _managerCin: '15000001',
  },
  {
    cin: '15000003', username: 'it.pgh',         fullName: 'Fares Jebali',
    email: 'it.pgh@poulina.local',         department: 'Information Technology',
    subsidiary: 'PGH',
    site: 'HQ',
    jobTitle: 'Head of IT - PGH',  role: 'IT_ADMINISTRATOR', isActive: true,
    lastLoginAt: daysAgo(6),  createdAt: daysAgo(340),
    _managerCin: '15000001',
  },
  {
    cin: '15000004', username: 'dispatcher.it',   fullName: 'Amira Ben Youssef',
    email: 'dispatcher.it@poulina.local',   department: 'Information Technology',
    subsidiary: 'PGH',
    site: 'HQ',
    jobTitle: 'IT Dispatcher', role: 'IT_ADMINISTRATOR', isActive: true,
    lastLoginAt: daysAgo(2), createdAt: daysAgo(200),
    _managerCin: '15000001',
  },
];

// ─── Main seed ────────────────────────────────────────────────────────────────

async function main() {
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

  // Pass 2: assign managers by resolving CINs → IDs
  const usersWithManager = USERS.filter((u) => u._managerCin);

  for (const u of usersWithManager) {
    const [target, manager] = await Promise.all([
      prisma.user.findUnique({ where: { cin: u.cin },            select: { id: true } }),
      prisma.user.findUnique({ where: { cin: u._managerCin },    select: { id: true } }),
    ]);
    if (target && manager) {
      await prisma.user.update({
        where: { id: target.id },
        data:  { managerId: manager.id },
      });
    }
  }

  console.log(`   ✓  ${usersWithManager.length} manager relationships assigned`);

  // ── Request assignment rules (Phase 5) ──────────────────────────────────────
  console.log('   → Seeding request assignment rules…');

  const [itAdmin, itPgh] = await Promise.all([
    prisma.user.findUnique({ where: { username: 'admin.it' }, select: { id: true } }),
    prisma.user.findUnique({ where: { username: 'it.pgh'  }, select: { id: true } }),
  ]);

  const RULES = [
    { subsidiary: 'DICK', site: 'Tunis', assigneeUserId: itAdmin?.id },
    { subsidiary: 'PGH',  site: 'HQ',    assigneeUserId: itPgh?.id },
  ].filter((r) => r.assigneeUserId);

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
