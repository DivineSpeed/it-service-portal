/**
 * Demo requests for manual QA — idempotent via fixed UUIDs.
 * Re-run safe: upserts by id, replaces approval steps each time.
 */

const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);
const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

/** Fixed ids so seed is idempotent */
export const DEMO_REQUEST_IDS = {
  DRAFT:              'a1000001-0001-4001-8001-000000000001',
  SUBMITTED_MANAGER:  'a1000001-0001-4001-8001-000000000002',
  SUBMITTED_GD:       'a1000001-0001-4001-8001-000000000003',
  APPROVED_ASSIGNED:  'a1000001-0001-4001-8001-000000000004',
  APPROVED_UNASSIGNED:'a1000001-0001-4001-8001-000000000005',
  IN_PROGRESS:        'a1000001-0001-4001-8001-000000000006',
  COMPLETED:          'a1000001-0001-4001-8001-000000000007',
  REJECTED:           'a1000001-0001-4001-8001-000000000008',
};

const DEMO_FORMS = {
  pc: {
    date: '2026-06-15',
    filiale: 'PGH',
    service: 'Informatique',
    fullName: 'Ahmed Benali',
    marque: 'Dell',
    configuration: 'Intel i7 / 16 Go RAM / 512 Go SSD',
    accessoires: 'Sacoche, souris sans fil',
    serialNumber: 'DL-784521903',
    usageType: 'mobility',
    acknowledgment: true,
  },
  pcRim: {
    date: '2026-05-28',
    filiale: 'PGH',
    service: 'Ressources Humaines',
    fullName: 'Rim Trabelsi',
    marque: 'Lenovo',
    configuration: 'Intel i5 / 8 Go RAM / 256 Go SSD',
    accessoires: 'Sacoche',
    serialNumber: 'LN-339201847',
    usageType: 'fixed',
    acknowledgment: true,
  },
  internet: {
    filiale: 'PGH',
    date: '2026-07-01',
    requestKind: 'new',
    fullName: 'Ahmed Benali',
    service: 'Informatique',
    seniority: '3 ans',
    motifs: 'Accès aux outils cloud et documentation technique pour le déploiement des postes.',
    accessHours: 'all_day',
    acknowledgment: true,
  },
  internetRejected: {
    filiale: 'PGH',
    date: '2026-06-20',
    requestKind: 'new',
    fullName: 'Rim Trabelsi',
    service: 'Ressources Humaines',
    seniority: '2 ans',
    motifs: 'Consultation occasionnelle de sites professionnels.',
    accessHours: 'morning',
    acknowledgment: true,
  },
  email: {
    fullName: 'Rim Trabelsi',
    filiale: 'PGH',
    service: 'Ressources Humaines',
    requestedEmail: 'rim.trabelsi@eddick.com.tn',
    infoNature: 'Échanges avec les prestataires RH et candidats externes.',
    externalContacts: 'Cabinet de recrutement Atlas RH',
    acknowledgment: true,
  },
  vpn: {
    filiale: 'PGH',
    date: '2026-07-05',
    fullName: 'Karim Bouaziz',
    service: 'Logistique',
    periodType: 'temporary',
    accessType: 'personalized',
    needs: 'Accès VPN pour supervision des flux logistiques pendant déplacement.',
    applications: 'ERP logistique, messagerie interne',
    tokenSerial: 'TK-882104',
    periodStart: '2026-07-10',
    periodEnd: '2026-08-10',
    acknowledgment: true,
  },
};

async function loadRefs(prisma) {
  const [
    ahmed, rim, karim,
    sana, gd,
    adminIt, itPgh,
    typePc, typeInternet, typeEmail, typeVpn,
  ] = await Promise.all([
    prisma.user.findUnique({ where: { username: 'ahmed.benali' } }),
    prisma.user.findUnique({ where: { username: 'rim.trabelsi' } }),
    prisma.user.findUnique({ where: { username: 'karim.bouaziz' } }),
    prisma.user.findUnique({ where: { username: 'sana.chaabane' } }),
    prisma.user.findUnique({ where: { username: 'gd.poulina' } }),
    prisma.user.findUnique({ where: { username: 'admin.it' } }),
    prisma.user.findUnique({ where: { username: 'it.pgh' } }),
    prisma.requestType.findFirst({ where: { name: 'Engagement PC portable' } }),
    prisma.requestType.findFirst({ where: { name: 'Accès Internet' } }),
    prisma.requestType.findFirst({ where: { name: 'Demande adresse mail' } }),
    prisma.requestType.findFirst({ where: { name: 'Accès VPN' } }),
  ]);

  if (!ahmed || !rim || !sana || !gd || !adminIt || !typePc || !typeInternet || !typeEmail) {
    throw new Error('seed-requests: missing users or types — run user/type seed first');
  }

  return {
    ahmed, rim, karim, sana, gd, adminIt, itPgh,
    typePc, typeInternet, typeEmail, typeVpn,
  };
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

/**
 * @param {import('@prisma/client').PrismaClient} prisma
 */
export async function seedDemoRequests(prisma) {
  const r = await loadRefs(prisma);

  // Ensure karim has PGH/Tunis (no assignment rule → unassigned demo)
  if (r.karim && (r.karim.subsidiary !== 'PGH' || r.karim.site !== 'Tunis')) {
    await prisma.user.update({
      where: { id: r.karim.id },
      data:  { subsidiary: 'PGH', site: 'Tunis' },
    });
  }

  const demos = [
    {
      id: DEMO_REQUEST_IDS.DRAFT,
      title: r.typePc.name,
      status: 'DRAFT',
      requesterId: r.ahmed.id,
      requestTypeId: r.typePc.id,
      formData: DEMO_FORMS.pc,
      submittedAt: null,
      assigneeId: null,
      steps: [],
    },
    {
      id: DEMO_REQUEST_IDS.SUBMITTED_MANAGER,
      title: r.typeInternet.name,
      status: 'SUBMITTED',
      requesterId: r.ahmed.id,
      requestTypeId: r.typeInternet.id,
      formData: DEMO_FORMS.internet,
      submittedAt: hoursAgo(14),
      assigneeId: null,
      steps: [
        { order: 1, stepType: 'LINE_MANAGER', status: 'PENDING', approverId: r.sana.id },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'WAITING', approverId: r.gd.id },
      ],
    },
    {
      id: DEMO_REQUEST_IDS.SUBMITTED_GD,
      title: r.typeEmail.name,
      status: 'SUBMITTED',
      requesterId: r.rim.id,
      requestTypeId: r.typeEmail.id,
      formData: DEMO_FORMS.email,
      submittedAt: daysAgo(3),
      assigneeId: null,
      steps: [
        {
          order: 1, stepType: 'LINE_MANAGER', status: 'APPROVED',
          approverId: r.sana.id, decidedAt: daysAgo(2),
          comment: 'Besoin métier confirmé',
        },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'PENDING', approverId: r.gd.id },
      ],
    },
    {
      id: DEMO_REQUEST_IDS.APPROVED_ASSIGNED,
      title: r.typePc.name,
      status: 'APPROVED',
      requesterId: r.ahmed.id,
      requestTypeId: r.typePc.id,
      formData: DEMO_FORMS.pc,
      submittedAt: daysAgo(5),
      assigneeId: r.adminIt.id,
      assignedAt: daysAgo(4),
      steps: [],
    },
    {
      id: DEMO_REQUEST_IDS.APPROVED_UNASSIGNED,
      title: r.typePc.name,
      status: 'APPROVED',
      requesterId: r.karim?.id ?? r.rim.id,
      requestTypeId: r.typePc.id,
      formData: {
        ...DEMO_FORMS.pc,
        fullName: r.karim?.fullName ?? 'Karim Bouaziz',
        service: 'Logistique',
        serialNumber: 'DL-991203445',
      },
      submittedAt: daysAgo(2),
      assigneeId: null,
      assignedAt: null,
      steps: [],
    },
    {
      id: DEMO_REQUEST_IDS.IN_PROGRESS,
      title: r.typePc.name,
      status: 'IN_PROGRESS',
      requesterId: r.rim.id,
      requestTypeId: r.typePc.id,
      formData: DEMO_FORMS.pcRim,
      submittedAt: daysAgo(7),
      assigneeId: r.adminIt.id,
      assignedAt: daysAgo(5),
      startedAt: daysAgo(1),
      steps: [],
    },
    {
      id: DEMO_REQUEST_IDS.COMPLETED,
      title: r.typePc.name,
      status: 'COMPLETED',
      requesterId: r.ahmed.id,
      requestTypeId: r.typePc.id,
      formData: {
        ...DEMO_FORMS.pc,
        date: '2026-05-10',
        serialNumber: 'DL-552198304',
      },
      submittedAt: daysAgo(14),
      assigneeId: r.adminIt.id,
      assignedAt: daysAgo(12),
      startedAt: daysAgo(10),
      completedAt: daysAgo(3),
      steps: [],
    },
    {
      id: DEMO_REQUEST_IDS.REJECTED,
      title: r.typeInternet.name,
      status: 'REJECTED',
      requesterId: r.rim.id,
      requestTypeId: r.typeInternet.id,
      formData: DEMO_FORMS.internetRejected,
      submittedAt: daysAgo(4),
      assigneeId: null,
      steps: [
        {
          order: 1, stepType: 'LINE_MANAGER', status: 'REJECTED',
          approverId: r.sana.id, decidedAt: daysAgo(3),
          comment: 'Justification insuffisante pour un accès Internet',
        },
        { order: 2, stepType: 'GENERAL_DIRECTOR', status: 'SKIPPED', approverId: r.gd.id },
      ],
    },
  ];

  // Optional: VPN in extended chain, manager approved, Dick IT pending
  if (r.typeVpn && r.karim) {
    const itDick = await prisma.user.findUnique({ where: { username: 'it.dick' } });
    if (itDick) {
      demos.push({
        id: 'a1000001-0001-4001-8001-000000000009',
        title: r.typeVpn.name,
        status: 'SUBMITTED',
        requesterId: r.karim.id,
        requestTypeId: r.typeVpn.id,
        formData: DEMO_FORMS.vpn,
        submittedAt: daysAgo(1),
        assigneeId: null,
        steps: [
          {
            order: 1, stepType: 'LINE_MANAGER', status: 'APPROVED',
            approverId: (await prisma.user.findUnique({ where: { username: 'leila.hamdi' } }))?.id
              ?? r.sana.id,
            decidedAt: hoursAgo(20),
          },
          {
            order: 2, stepType: 'GENERAL_DIRECTOR', status: 'APPROVED',
            approverId: r.gd.id, decidedAt: hoursAgo(8),
          },
          { order: 3, stepType: 'INFO_RESP_DICK', status: 'PENDING', approverId: itDick.id },
          { order: 4, stepType: 'INFO_RESP_PGH', status: 'WAITING', approverId: r.itPgh?.id ?? r.gd.id },
        ],
      });
    }
  }

  for (const demo of demos) {
    const { steps, ...request } = demo;
    await upsertRequest(prisma, request, steps);
  }

  return demos.length;
}
