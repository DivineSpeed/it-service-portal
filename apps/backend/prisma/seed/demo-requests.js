/**
 * Demo requests for manual QA — idempotent via fixed UUIDs (Phase 6.5b).
 * Re-run safe: upserts by id, replaces approval steps each time.
 *
 * 2 requests per active request type (5 types × 2 = 10), using different
 * seeded employees, spread across every lifecycle checkpoint: DRAFT,
 * SUBMITTED (at various chain positions), APPROVED (assigned + one
 * deliberately unassigned — bilel.nasri sits in HX-3/ST-3, the one
 * subsidiary/site combo index.js leaves without a RequestAssignmentRule),
 * IN_PROGRESS, COMPLETED, REJECTED.
 *
 * Approver/assignee ids below are hand-matched to the real org chart and the
 * real RequestAssignmentRule set in index.js — every submitter's manager here
 * is their actual seeded manager, and every assignee is whoever the matching
 * rule would really resolve to (see the mapping comment above each demo).
 *
 * Every submitted/approved step carries a real signature URL — index.js
 * guarantees every user has one (real or generated) before this ever runs,
 * so this file just reads `user.signatureImage` directly.
 */

const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);
const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

export const DEMO_REQUEST_IDS = {
  PC_DRAFT:           'a1000001-0001-4001-8001-000000000001',
  PC_APPROVED:        'a1000001-0001-4001-8001-000000000002',
  INTERNET_SUBMITTED: 'a1000001-0001-4001-8001-000000000003',
  INTERNET_REJECTED:  'a1000001-0001-4001-8001-000000000004',
  VPN_PENDING_GD:     'a1000001-0001-4001-8001-000000000005',
  VPN_PENDING_DICK:   'a1000001-0001-4001-8001-000000000006',
  EMAIL_APPROVED:     'a1000001-0001-4001-8001-000000000007',
  EMAIL_IN_PROGRESS:  'a1000001-0001-4001-8001-000000000008',
  IP_UNASSIGNED:      'a1000001-0001-4001-8001-000000000009',
  IP_COMPLETED:       'a1000001-0001-4001-8001-00000000000a',
};

async function loadRefs(prisma) {
  const usernames = [
    'ahmed.benali', 'sana.chaabane', 'sami.cherif', 'nadia.ayari', 'gd.poulina',
    'it.dick', 'it.pgh', 'admin.it', 'fedi.kammoun', 'rym.belhaj', 'anis.chaouch', 'salma.trabelsi',
    'youssef.malek', 'sabrine.aloui', 'hamza.bouzid', 'emna.sfaxi', 'aymen.jendoubi',
    'mouna.bahri', 'chaker.riahi', 'rania.zouari', 'bilel.nasri',
  ];
  const typeNames = ['PC Portable', 'Accès Internet', 'Accès VPN', 'Demande adresse mail', 'Dérogation IP'];

  const [users, types] = await Promise.all([
    prisma.user.findMany({ where: { username: { in: usernames } } }),
    prisma.requestType.findMany({ where: { name: { in: typeNames } } }),
  ]);

  const u = Object.fromEntries(users.map((x) => [x.username, x]));
  const t = Object.fromEntries(types.map((x) => [x.name, x]));

  for (const name of usernames) {
    if (!u[name]) throw new Error(`demo-requests: missing user "${name}" — run user seed first`);
  }
  for (const name of typeNames) {
    if (!t[name]) throw new Error(`demo-requests: missing request type "${name}" — run type seed first`);
  }

  return { u, t };
}

async function upsertRequest(prisma, data, steps = []) {
  const { id, ...fields } = data;

  await prisma.request.upsert({
    where:  { id },
    update: fields,
    create: { id, ...fields },
  });

  await prisma.approvalStep.deleteMany({ where: { requestId: id } });

  if (steps.length) {
    await prisma.approvalStep.createMany({
      data: steps.map((s) => ({ ...s, requestId: id })),
    });
  }
}

function isoDate(daysOffset = 0) {
  return new Date(Date.now() - daysOffset * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function requesterFields(user, dateDaysAgo = 0) {
  return {
    fullName: user.fullName, service: user.department, subsidiary: user.subsidiary, site: user.site,
    date: isoDate(dateDaysAgo),
  };
}

/**
 * @param {import('@prisma/client').PrismaClient} prisma
 */
export async function seedDemoRequests(prisma) {
  const { u, t } = await loadRefs(prisma);

  // index.js already guaranteed every user has a signature (real or generated)
  // before calling this — just read it.
  const sig = Object.fromEntries(Object.keys(u).map((name) => [name, u[name].signatureImage]));

  const demos = [
    // ── PC Portable (STANDARD: Manager → GD) ──────────────────────────────────
    // youssef.malek: HX-1/ST-2 → manager sana.chaabane, assignee admin.it
    {
      id: DEMO_REQUEST_IDS.PC_DRAFT,
      title: t['PC Portable'].name,
      status: 'DRAFT',
      requesterId: u['youssef.malek'].id,
      requestTypeId: t['PC Portable'].id,
      formData: {
        ...requesterFields(u['youssef.malek']),
        marque: 'Dell', configuration: 'Intel i7 / 16 Go RAM / 512 Go SSD',
        accessoires: 'Sacoche, souris sans fil', serialNumber: 'DL-784521903', usageType: 'mobility',
      },
      submittedAt: null,
      steps: [],
    },
    // sabrine.aloui: HX-1/ST-4 → manager sami.cherif, assignee fedi.kammoun
    {
      id: DEMO_REQUEST_IDS.PC_APPROVED,
      title: t['PC Portable'].name,
      status: 'APPROVED',
      requesterId: u['sabrine.aloui'].id,
      requestTypeId: t['PC Portable'].id,
      formData: {
        ...requesterFields(u['sabrine.aloui']),
        marque: 'Lenovo', configuration: 'Intel i5 / 8 Go RAM / 256 Go SSD',
        accessoires: 'Sacoche', serialNumber: 'LN-339201847', usageType: 'fixed',
      },
      employeeSignatureImage: sig['sabrine.aloui'],
      submittedAt: daysAgo(6),
      assigneeId: u['fedi.kammoun'].id,
      assignedAt: daysAgo(6),
      steps: [
        { order: 1, stepType: 'LINE_MANAGER', status: 'APPROVED', approverId: u['sami.cherif'].id, decidedAt: daysAgo(5), signatureImage: sig['sami.cherif'] },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'APPROVED', approverId: u['gd.poulina'].id, decidedAt: daysAgo(4), signatureImage: sig['gd.poulina'] },
      ],
    },

    // ── Accès Internet (STANDARD: Manager → GD) ───────────────────────────────
    // hamza.bouzid: HX-1/ST-6 → manager sami.cherif, assignee fedi.kammoun
    {
      id: DEMO_REQUEST_IDS.INTERNET_SUBMITTED,
      title: t['Accès Internet'].name,
      status: 'SUBMITTED',
      requesterId: u['hamza.bouzid'].id,
      requestTypeId: t['Accès Internet'].id,
      formData: {
        ...requesterFields(u['hamza.bouzid']),
        requestKind: 'new', seniority: '1 an',
        motifs: 'Accès aux outils cloud et à la documentation technique pour le support terrain.',
      },
      employeeSignatureImage: sig['hamza.bouzid'],
      submittedAt: hoursAgo(10),
      assigneeId: u['fedi.kammoun'].id,
      assignedAt: hoursAgo(10),
      steps: [
        { order: 1, stepType: 'LINE_MANAGER', status: 'PENDING', approverId: u['sami.cherif'].id },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'WAITING', approverId: u['gd.poulina'].id },
      ],
    },
    // emna.sfaxi: HX-2/ST-1 → manager nadia.ayari, assignee rym.belhaj
    {
      id: DEMO_REQUEST_IDS.INTERNET_REJECTED,
      title: t['Accès Internet'].name,
      status: 'REJECTED',
      requesterId: u['emna.sfaxi'].id,
      requestTypeId: t['Accès Internet'].id,
      formData: {
        ...requesterFields(u['emna.sfaxi']),
        requestKind: 'new', seniority: '6 mois',
        motifs: 'Consultation occasionnelle de sites professionnels.',
      },
      employeeSignatureImage: sig['emna.sfaxi'],
      submittedAt: daysAgo(4),
      assigneeId: u['rym.belhaj'].id,
      assignedAt: daysAgo(4),
      steps: [
        {
          order: 1, stepType: 'LINE_MANAGER', status: 'REJECTED',
          approverId: u['nadia.ayari'].id, decidedAt: daysAgo(3), signatureImage: sig['nadia.ayari'],
          comment: 'Justification insuffisante pour un accès Internet.',
        },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'SKIPPED', approverId: u['gd.poulina'].id },
      ],
    },

    // ── Accès VPN (EXTENDED: Manager → GD → INFO_RESP_DICK → INFO_RESP_PGH) ───
    // aymen.jendoubi: HX-2/ST-2 → manager nadia.ayari, assignee rym.belhaj
    {
      id: DEMO_REQUEST_IDS.VPN_PENDING_GD,
      title: t['Accès VPN'].name,
      status: 'SUBMITTED',
      requesterId: u['aymen.jendoubi'].id,
      requestTypeId: t['Accès VPN'].id,
      formData: {
        ...requesterFields(u['aymen.jendoubi']),
        periodType: 'temporary', accessType: 'personalized',
        needs: 'Accès VPN pour clôture financière à distance.', applications: 'ERP, messagerie interne.',
      },
      employeeSignatureImage: sig['aymen.jendoubi'],
      submittedAt: daysAgo(2),
      assigneeId: u['rym.belhaj'].id,
      assignedAt: daysAgo(2),
      steps: [
        { order: 1, stepType: 'LINE_MANAGER', status: 'APPROVED', approverId: u['nadia.ayari'].id, decidedAt: daysAgo(1), signatureImage: sig['nadia.ayari'] },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'PENDING', approverId: u['gd.poulina'].id },
        { order: 3, stepType: 'INFO_RESP_DICK', status: 'WAITING', approverId: u['it.dick'].id },
        { order: 4, stepType: 'INFO_RESP_PGH', status: 'WAITING', approverId: u['it.pgh'].id },
      ],
    },
    // mouna.bahri: HX-2/ST-5 → manager sana.chaabane, assignee anis.chaouch
    {
      id: DEMO_REQUEST_IDS.VPN_PENDING_DICK,
      title: t['Accès VPN'].name,
      status: 'SUBMITTED',
      requesterId: u['mouna.bahri'].id,
      requestTypeId: t['Accès VPN'].id,
      formData: {
        ...requesterFields(u['mouna.bahri']),
        periodType: 'permanent', accessType: 'full',
        needs: 'Accès VPN permanent pour astreinte RH.', applications: 'SIRH, messagerie interne.',
      },
      employeeSignatureImage: sig['mouna.bahri'],
      submittedAt: daysAgo(3),
      assigneeId: u['anis.chaouch'].id,
      assignedAt: daysAgo(3),
      steps: [
        { order: 1, stepType: 'LINE_MANAGER', status: 'APPROVED', approverId: u['sana.chaabane'].id, decidedAt: daysAgo(2), signatureImage: sig['sana.chaabane'] },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'APPROVED', approverId: u['gd.poulina'].id, decidedAt: daysAgo(1), signatureImage: sig['gd.poulina'] },
        { order: 3, stepType: 'INFO_RESP_DICK', status: 'PENDING', approverId: u['it.dick'].id },
        { order: 4, stepType: 'INFO_RESP_PGH', status: 'WAITING', approverId: u['it.pgh'].id },
      ],
    },

    // ── Demande adresse mail (STANDARD: Manager → GD) ─────────────────────────
    // chaker.riahi: HX-2/ST-6 → manager sana.chaabane, assignee anis.chaouch
    {
      id: DEMO_REQUEST_IDS.EMAIL_APPROVED,
      title: t['Demande adresse mail'].name,
      status: 'APPROVED',
      requesterId: u['chaker.riahi'].id,
      requestTypeId: t['Demande adresse mail'].id,
      formData: {
        ...requesterFields(u['chaker.riahi']),
        requestedEmail: 'chaker.riahi@eddick.com.tn',
        infoNature: 'Échanges avec candidats et cabinets de recrutement externes.',
        externalContacts: 'Cabinet Atlas RH',
      },
      employeeSignatureImage: sig['chaker.riahi'],
      submittedAt: daysAgo(3),
      assigneeId: u['anis.chaouch'].id,
      assignedAt: daysAgo(3),
      steps: [
        { order: 1, stepType: 'LINE_MANAGER', status: 'APPROVED', approverId: u['sana.chaabane'].id, decidedAt: daysAgo(2), signatureImage: sig['sana.chaabane'] },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'APPROVED', approverId: u['gd.poulina'].id, decidedAt: daysAgo(1), signatureImage: sig['gd.poulina'] },
      ],
    },
    // rania.zouari: HX-3/ST-2 → manager sami.cherif, assignee salma.trabelsi
    {
      id: DEMO_REQUEST_IDS.EMAIL_IN_PROGRESS,
      title: t['Demande adresse mail'].name,
      status: 'IN_PROGRESS',
      requesterId: u['rania.zouari'].id,
      requestTypeId: t['Demande adresse mail'].id,
      formData: {
        ...requesterFields(u['rania.zouari']),
        requestedEmail: 'rania.zouari@eddick.com.tn',
        infoNature: 'Échanges avec transporteurs et fournisseurs logistiques.',
        externalContacts: 'DHL, Aramex',
      },
      employeeSignatureImage: sig['rania.zouari'],
      submittedAt: daysAgo(7),
      assigneeId: u['salma.trabelsi'].id,
      assignedAt: daysAgo(6),
      startedAt: daysAgo(1),
      steps: [
        { order: 1, stepType: 'LINE_MANAGER', status: 'APPROVED', approverId: u['sami.cherif'].id, decidedAt: daysAgo(6), signatureImage: sig['sami.cherif'] },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'APPROVED', approverId: u['gd.poulina'].id, decidedAt: daysAgo(5), signatureImage: sig['gd.poulina'] },
      ],
    },

    // ── Dérogation IP (STANDARD_WITH_IT: Manager → GD → INFO_RESP_DICK) ───────
    // bilel.nasri: HX-3/ST-3 → manager nadia.ayari, **no assignment rule** —
    // genuinely unassigned, matching what resolveAssigneeId() would really do.
    {
      id: DEMO_REQUEST_IDS.IP_UNASSIGNED,
      title: t['Dérogation IP'].name,
      status: 'APPROVED',
      requesterId: u['bilel.nasri'].id,
      requestTypeId: t['Dérogation IP'].id,
      formData: {
        ...requesterFields(u['bilel.nasri']),
        duration: '2 semaines',
        motifs: 'Test applicatif nécessitant une IP fixe temporaire pour un fournisseur externe.',
      },
      employeeSignatureImage: sig['bilel.nasri'],
      submittedAt: daysAgo(2),
      assigneeId: null,
      assignedAt: null,
      steps: [
        { order: 1, stepType: 'LINE_MANAGER', status: 'APPROVED', approverId: u['nadia.ayari'].id, decidedAt: daysAgo(2), signatureImage: sig['nadia.ayari'] },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'APPROVED', approverId: u['gd.poulina'].id, decidedAt: daysAgo(1), signatureImage: sig['gd.poulina'] },
        { order: 3, stepType: 'INFO_RESP_DICK', status: 'APPROVED', approverId: u['it.dick'].id, decidedAt: hoursAgo(20), signatureImage: sig['it.dick'] },
      ],
    },
    // ahmed.benali: HX-1/ST-1 → manager sana.chaabane, assignee admin.it
    {
      id: DEMO_REQUEST_IDS.IP_COMPLETED,
      title: t['Dérogation IP'].name,
      status: 'COMPLETED',
      requesterId: u['ahmed.benali'].id,
      requestTypeId: t['Dérogation IP'].id,
      formData: {
        ...requesterFields(u['ahmed.benali']),
        duration: '1 mois',
        motifs: 'Déploiement d’un poste de développement nécessitant une IP fixe dédiée.',
      },
      employeeSignatureImage: sig['ahmed.benali'],
      submittedAt: daysAgo(14),
      assigneeId: u['admin.it'].id,
      assignedAt: daysAgo(12),
      startedAt: daysAgo(10),
      completedAt: daysAgo(3),
      steps: [
        { order: 1, stepType: 'LINE_MANAGER', status: 'APPROVED', approverId: u['sana.chaabane'].id, decidedAt: daysAgo(13), signatureImage: sig['sana.chaabane'] },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'APPROVED', approverId: u['gd.poulina'].id, decidedAt: daysAgo(13), signatureImage: sig['gd.poulina'] },
        { order: 3, stepType: 'INFO_RESP_DICK', status: 'APPROVED', approverId: u['it.dick'].id, decidedAt: daysAgo(12), signatureImage: sig['it.dick'] },
      ],
    },
  ];

  // Mirrors requests.service.js's real createRequest/persistSubmittedRequest:
  // every request — draft or submitted — freezes the type's template at
  // creation time. Seeded fixtures skipped this before, so the snapshot-lock
  // feature had zero demo coverage.
  const typeById = Object.fromEntries(Object.values(t).map((type) => [type.id, type]));
  for (const demo of demos) {
    const type = typeById[demo.requestTypeId];
    demo.templateVersion = type.templateVersion;
    demo.templateSnapshot = type.formTemplate;
  }

  for (const demo of demos) {
    const { steps, ...request } = demo;
    await upsertRequest(prisma, request, steps);
  }

  return demos.length;
}
