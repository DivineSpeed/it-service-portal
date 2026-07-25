/**
 * seed-demo-requests.js — creates 14 demo requests via real API calls
 * (submit → approve/reject → assign → start → complete → reassign)
 * instead of hand-constructing final DB rows, so every timeline/audit/event
 * record is exactly what a real user's actions would produce — the same
 * reason a hand-inserted request had no RequestAssignmentEvent/
 * RequestProgressEvent rows and a visibly worse timeline than anything
 * created through real use.
 *
 * What each scenario is there to demonstrate is documented in
 * docs/base-docs/demo-data-reference.md — keep that file in sync with the
 * scenarios below when either changes.
 *
 * A final, purely cosmetic pass backdates only the timestamp columns
 * (submittedAt, decidedAt, assignedAt, occurredAt, startedAt, completedAt)
 * so the demo set still looks realistically aged (submitted days ago,
 * decided over the following days, etc.) — every other column (who did
 * what, comments, outcome) is produced by the real flow and never touched.
 * Titles are left exactly as the real API generates them — this data is
 * meant to look like genuine production activity, not a labeled demo set.
 *
 * Requires: backend running on port 3000, DISABLE_RATE_LIMIT=true in .env,
 * and a just-reset/seeded DB (npm run db:reset or npm run seed) so the real
 * routing rules match the subsidiary/site → assignee mapping this script
 * assumes for each scenario (see the comment above each one). This is no
 * longer part of the automatic seed pipeline — it needs a live server to
 * call, unlike scripts/seed/index.js's other steps.
 *
 * This script only ever runs once against a freshly reset DB (see the
 * pipeline in scripts/seed/index.js's header) — it isn't designed to be
 * re-run standalone against an already-seeded one. It refuses to run if any
 * Request row already exists, rather than silently wiping/recreating a
 * previous run's data (a marker-tagged wipe-and-redo was considered and
 * rejected — it only exists to support re-running this script in isolation
 * while iterating on it, which isn't this project's real workflow).
 *
 * Run: node --env-file=.env scripts/seed/seed-demo-requests.js
 */

import prisma from '../../src/lib/storage/prisma.js';
import { CREDENTIALS } from './demo-credentials.js';

const BASE = 'http://localhost:3000/api/v1';

const cookies = {};

async function login(username) {
  if (cookies[username]) return cookies[username];
  const { cin, password } = CREDENTIALS[username];
  const res = await fetch(`${BASE}/auth/login`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ cin, password }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new Error(`login failed for ${username}: ${res.status} ${JSON.stringify(json)}`);
  }
  const cookie = (res.headers.get('set-cookie') ?? '').split(';')[0];
  cookies[username] = cookie;
  return cookie;
}

async function call(method, path, cookie, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body:    body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = null; }
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${JSON.stringify(json)}`);
  return json.data;
}

async function submitAs(username, requestTypeId, formData) {
  const cookie = await login(username);
  return call('POST', '/requests', cookie, { requestTypeId, formData, submit: true });
}

async function draftAs(username, requestTypeId, formData) {
  const cookie = await login(username);
  return call('POST', '/requests', cookie, { requestTypeId, formData, submit: false });
}

async function approveAs(username, requestId, comment, formData) {
  const cookie = await login(username);
  const body = {};
  if (comment) body.comment = comment;
  if (formData) body.formData = formData;
  return call('POST', `/requests/${requestId}/approve`, cookie, body);
}

async function rejectAs(username, requestId, comment) {
  const cookie = await login(username);
  return call('POST', `/requests/${requestId}/reject`, cookie, { comment });
}

async function startAs(username, requestId) {
  const cookie = await login(username);
  return call('POST', `/requests/${requestId}/start`, cookie);
}

async function completeAs(username, requestId, outcome, comment) {
  const cookie = await login(username);
  return call('POST', `/requests/${requestId}/complete`, cookie, { outcome, comment });
}

async function reassignAs(username, requestId, assigneeUserId) {
  const cookie = await login(username);
  return call('PATCH', `/requests/${requestId}/assign`, cookie, { assigneeUserId });
}

async function clearManagerAs(username, targetUserId) {
  const cookie = await login(username);
  return call('PATCH', `/users/${targetUserId}/manager`, cookie, { managerId: null });
}

async function setActiveAs(username, targetUserId, isActive) {
  const cookie = await login(username);
  return call('PATCH', `/users/${targetUserId}/status`, cookie, { isActive });
}

async function setRoleAs(username, targetUserId, role, { force = false } = {}) {
  const cookie = await login(username);
  return call('PATCH', `/users/${targetUserId}/role`, cookie, { role, force });
}

async function findUserId(username) {
  const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
  if (!user) throw new Error(`Missing user "${username}" — run npm run seed:all first`);
  return user.id;
}

// ─── Backdating (cosmetic only — every other column already came from the
// real flow above) ────────────────────────────────────────────────────────

function daysAgo(d) { return new Date(Date.now() - d * 24 * 60 * 60 * 1000); }
function daysFromNow(d) { return new Date(Date.now() + d * 24 * 60 * 60 * 1000); }
function hoursAgo(h) { return new Date(Date.now() - h * 60 * 60 * 1000); }
function isoToday() { return new Date().toISOString().slice(0, 10); }
function isoDate(date) { return date.toISOString().slice(0, 10); }

async function backdate(requestId, { submittedAt, assignedAt, startedAt, completedAt, stepDates = [] } = {}) {
  const data = {};
  if (submittedAt) data.submittedAt = submittedAt;
  if (assignedAt !== undefined) data.assignedAt = assignedAt;
  if (startedAt) data.startedAt = startedAt;
  if (completedAt) data.completedAt = completedAt;
  if (Object.keys(data).length) {
    await prisma.request.update({ where: { id: requestId }, data });
  }

  for (const { order, decidedAt } of stepDates) {
    // eslint-disable-next-line no-await-in-loop
    await prisma.approvalStep.updateMany({ where: { requestId, order }, data: { decidedAt } });
  }

  if (assignedAt) {
    await prisma.requestAssignmentEvent.updateMany({ where: { requestId, order: 1 }, data: { assignedAt } });
  }
  if (startedAt) {
    await prisma.requestProgressEvent.updateMany({ where: { requestId, type: 'STARTED' }, data: { occurredAt: startedAt } });
  }
  if (completedAt) {
    await prisma.requestProgressEvent.updateMany({ where: { requestId, type: 'COMPLETED' }, data: { occurredAt: completedAt } });
  }
}

// Backdates one specific (non-order-1) RequestAssignmentEvent — for a
// reassignment staged to land chronologically between two backdated
// approval steps, rather than the general backdate() above (which only
// ever touches the request's very first, order-1 assignment).
async function backdateAssignmentEvent(requestId, order, assignedAt) {
  await prisma.requestAssignmentEvent.updateMany({ where: { requestId, order }, data: { assignedAt } });
}

// ─── Reference data (read-only lookups — not a substitute for the real
// create/submit/approve/... calls above, which do all the actual writing) ──

async function loadTypeIds() {
  const types = await prisma.requestType.findMany({
    where:  { name: { in: ['PC Portable', 'Accès Internet', 'Accès VPN', 'Demande adresse mail', 'Dérogation IP'] } },
    select: { id: true, name: true },
  });
  const byName = Object.fromEntries(types.map((t) => [t.name, t.id]));
  for (const name of ['PC Portable', 'Accès Internet', 'Accès VPN', 'Demande adresse mail', 'Dérogation IP']) {
    if (!byName[name]) throw new Error(`Missing request type "${name}" — run npm run seed first`);
  }
  return byName;
}

async function requesterFields(username) {
  const user = await prisma.user.findUnique({ where: { username }, select: { fullName: true, department: true, subsidiary: true, site: true } });
  if (!user) throw new Error(`Missing user "${username}" — run npm run seed first`);
  return { fullName: user.fullName, service: user.department, subsidiary: user.subsidiary, site: user.site, date: isoToday() };
}

async function guardAgainstExistingRequests() {
  const existing = await prisma.request.count();
  if (existing > 0) {
    throw new Error(
      `Refusing to run — ${existing} Request row(s) already exist. This script only runs against a `
      + 'freshly reset DB; run `npm run db:reset` (then the rest of the seed pipeline) first.',
    );
  }
}

// ─── Scenarios ────────────────────────────────────────────────────────────

async function main() {
  console.log('🌱  Seeding demo requests via the real API...\n');
  await guardAgainstExistingRequests();
  const t = await loadTypeIds();
  let created = 0;

  // ── PC Portable (STANDARD: Manager → GD) ────────────────────────────────
  {
    // youssef.malek: HX-1/ST-2 → manager sana.chaabane. Draft only, never submitted.
    const rf = await requesterFields('youssef.malek');
    await draftAs('youssef.malek', t['PC Portable'], {
      ...rf, marque: 'Dell', configuration: 'Intel i7 / 16 Go RAM / 512 Go SSD',
      accessoires: 'Sacoche, souris sans fil', serialNumber: 'DL-784521903', usageType: 'mobility',
    });
    created += 1;
  }
  {
    // sabrine.aloui: HX-1/ST-4 → manager sami.cherif, real rule routes to fedi.kammoun.
    const rf = await requesterFields('sabrine.aloui');
    const req = await submitAs('sabrine.aloui', t['PC Portable'], {
      ...rf, marque: 'Lenovo', configuration: 'Intel i5 / 8 Go RAM / 256 Go SSD',
      accessoires: 'Sacoche', serialNumber: 'LN-339201847', usageType: 'fixed',
    });
    await approveAs('sami.cherif', req.id);
    await approveAs('gd.poulina', req.id);
    await backdate(req.id, {
      submittedAt: daysAgo(6), assignedAt: daysAgo(6),
      stepDates: [{ order: 1, decidedAt: daysAgo(5) }, { order: 2, decidedAt: daysAgo(4) }],
    });
    created += 1;
  }

  // ── Accès Internet (STANDARD: Manager → GD) ─────────────────────────────
  {
    // hamza.bouzid: HX-1/ST-6 → manager sami.cherif. Pending at step 1.
    const rf = await requesterFields('hamza.bouzid');
    const req = await submitAs('hamza.bouzid', t['Accès Internet'], {
      ...rf, requestKind: 'new', seniority: '1 an',
      motifs: 'Accès aux outils cloud et à la documentation technique pour le support terrain.',
    });
    await backdate(req.id, { submittedAt: hoursAgo(10), assignedAt: hoursAgo(10) });
    created += 1;
  }
  {
    // emna.sfaxi: HX-2/ST-1 → manager nadia.ayari. Rejected at step 1.
    const rf = await requesterFields('emna.sfaxi');
    const req = await submitAs('emna.sfaxi', t['Accès Internet'], {
      ...rf, requestKind: 'new', seniority: '6 mois',
      motifs: 'Consultation occasionnelle de sites professionnels.',
    });
    await rejectAs('nadia.ayari', req.id, 'Justification insuffisante pour un accès Internet.');
    await backdate(req.id, { submittedAt: daysAgo(4), assignedAt: daysAgo(4), stepDates: [{ order: 1, decidedAt: daysAgo(3) }] });
    created += 1;
  }

  // ── Accès VPN (EXTENDED: Manager → GD → INFO_RESP_DICK → INFO_RESP_PGH) ─
  {
    // aymen.jendoubi: HX-2/ST-2 → manager nadia.ayari. Approved by manager,
    // pending at GD (Hichem Mansouri) — step 1's decidedAt is backdated past
    // the 48h aging threshold on purpose, so this row shows the Pending
    // Approvals inbox's aging tint (getApprovalTurnAt reads it off the
    // previous step's decidedAt, not the request's overall submittedAt).
    const rf = await requesterFields('aymen.jendoubi');
    const req = await submitAs('aymen.jendoubi', t['Accès VPN'], {
      ...rf, periodType: 'temporary', accessType: 'personalized',
      needs: 'Accès VPN pour clôture financière à distance.', applications: 'ERP, messagerie interne.',
    });
    await approveAs('nadia.ayari', req.id);
    await backdate(req.id, { submittedAt: daysAgo(4), assignedAt: daysAgo(4), stepDates: [{ order: 1, decidedAt: daysAgo(3) }] });
    created += 1;
  }
  {
    // mouna.bahri: HX-2/ST-5 → manager sana.chaabane, real rule routes to
    // anis.chaouch — auto-assigned the instant the request is submitted
    // (persistSubmittedRequest resolves the assignee at creation regardless
    // of chain length; see requests.service.js), so assignedAt always
    // matches submittedAt here, never a later date. Full 4-step chain
    // approved, anis starts fulfillment — then a dispatcher (it.pgh)
    // reassigns it to salma.trabelsi mid-flight, and salma picks it back up.
    // Reassigning an IN_PROGRESS request resets it to APPROVED and clears
    // startedAt (see requests.assignment.js's isReassignMidProgress), giving
    // a RESET timeline entry alongside the new assignment event, followed by
    // a second STARTED event once the new assignee resumes it — every other
    // reassignment in this seed set happens before anyone starts work, so
    // this is the only one showing a full hand-off-mid-flight recovery.
    const rf = await requesterFields('mouna.bahri');
    const req = await submitAs('mouna.bahri', t['Accès VPN'], {
      ...rf, periodType: 'permanent', accessType: 'full',
      needs: 'Accès VPN permanent pour astreinte RH.', applications: 'SIRH, messagerie interne.',
    });
    await approveAs('sana.chaabane', req.id);
    await approveAs('gd.poulina', req.id);
    await approveAs('it.dick', req.id, undefined, {
      tokenSerial: 'TK-558214', deviceSerial: 'MB-902371',
      periodStart: isoDate(daysAgo(5)), periodEnd: isoDate(daysFromNow(360)),
    });
    await approveAs('it.pgh', req.id);
    await startAs('anis.chaouch', req.id);
    await backdate(req.id, {
      submittedAt: daysAgo(6), assignedAt: daysAgo(6), startedAt: daysAgo(3),
      stepDates: [
        { order: 1, decidedAt: daysAgo(5) }, { order: 2, decidedAt: daysAgo(5) },
        { order: 3, decidedAt: daysAgo(4) }, { order: 4, decidedAt: daysAgo(4) },
      ],
    });
    await reassignAs('it.pgh', req.id, await findUserId('salma.trabelsi'));
    await startAs('salma.trabelsi', req.id);
    created += 1;
  }

  // ── Demande adresse mail (STANDARD: Manager → GD) ───────────────────────
  {
    // chaker.riahi: HX-2/ST-6 → manager sana.chaabane, real rule auto-assigns
    // to anis.chaouch. Fully approved, THEN manually reassigned twice by two
    // different AdminManagers in a row (it.dick → rym.belhaj, then it.pgh →
    // fedi.kammoun) — real dispatcher hand-offs, not automatic side effects,
    // so the timeline shows three distinct assignment entries: the original
    // auto-assignment, then each manual reassignment with its own actor.
    const rf = await requesterFields('chaker.riahi');
    const req = await submitAs('chaker.riahi', t['Demande adresse mail'], {
      ...rf, requestedEmail: 'chaker.riahi@eddick.com.tn',
      infoNature: 'Échanges avec candidats et cabinets de recrutement externes.',
      externalContacts: 'Cabinet Atlas RH',
    });
    await approveAs('sana.chaabane', req.id);
    await approveAs('gd.poulina', req.id);
    await reassignAs('it.dick', req.id, await findUserId('rym.belhaj'));
    await reassignAs('it.pgh', req.id, await findUserId('fedi.kammoun'));
    await backdate(req.id, {
      submittedAt: daysAgo(3), assignedAt: daysAgo(3),
      stepDates: [{ order: 1, decidedAt: daysAgo(2) }, { order: 2, decidedAt: daysAgo(1) }],
    });
    created += 1;
  }
  {
    // rania.zouari: HX-3/ST-2 → manager sami.cherif, real rule routes to salma.trabelsi. IN_PROGRESS.
    const rf = await requesterFields('rania.zouari');
    const req = await submitAs('rania.zouari', t['Demande adresse mail'], {
      ...rf, requestedEmail: 'rania.zouari@eddick.com.tn',
      infoNature: 'Échanges avec transporteurs et fournisseurs logistiques.',
      externalContacts: 'DHL, Aramex',
    });
    await approveAs('sami.cherif', req.id);
    await approveAs('gd.poulina', req.id);
    await startAs('salma.trabelsi', req.id);
    await backdate(req.id, {
      submittedAt: daysAgo(7), assignedAt: daysAgo(7), startedAt: daysAgo(1),
      stepDates: [{ order: 1, decidedAt: daysAgo(6) }, { order: 2, decidedAt: daysAgo(5) }],
    });
    created += 1;
  }

  // ── Dérogation IP (STANDARD_WITH_IT: Manager → GD → INFO_RESP_DICK) ─────
  {
    // bilel.nasri: HX-3/ST-3 — no assignment rule for this combo, genuinely unassigned.
    const rf = await requesterFields('bilel.nasri');
    const req = await submitAs('bilel.nasri', t['Dérogation IP'], {
      ...rf, duration: '2 semaines',
      motifs: 'Test applicatif nécessitant une IP fixe temporaire pour un fournisseur externe.',
    });
    await approveAs('nadia.ayari', req.id);
    await approveAs('gd.poulina', req.id);
    await approveAs('it.dick', req.id);
    await backdate(req.id, {
      submittedAt: daysAgo(2),
      stepDates: [{ order: 1, decidedAt: daysAgo(2) }, { order: 2, decidedAt: daysAgo(1) }, { order: 3, decidedAt: hoursAgo(20) }],
    });
    created += 1;
  }
  {
    // ahmed.benali: HX-1/ST-1 → manager sana.chaabane, real rule routes to admin.it. COMPLETED.
    const rf = await requesterFields('ahmed.benali');
    const req = await submitAs('ahmed.benali', t['Dérogation IP'], {
      ...rf, duration: '1 mois',
      motifs: 'Déploiement d’un poste de développement nécessitant une IP fixe dédiée.',
    });
    await approveAs('sana.chaabane', req.id);
    await approveAs('gd.poulina', req.id);
    await approveAs('it.dick', req.id);
    await startAs('admin.it', req.id);
    await completeAs('admin.it', req.id, 'SUCCESS');
    await backdate(req.id, {
      submittedAt: daysAgo(14), assignedAt: daysAgo(14), startedAt: daysAgo(10), completedAt: daysAgo(3),
      stepDates: [{ order: 1, decidedAt: daysAgo(13) }, { order: 2, decidedAt: daysAgo(13) }, { order: 3, decidedAt: daysAgo(12) }],
    });
    created += 1;
  }

  // ── Accès VPN (EXTENDED), completed with a FAILED outcome ───────────────
  {
    // sabrine.aloui: HX-1/ST-4 → manager sami.cherif, real rule routes to
    // fedi.kammoun. Full 4-step chain approved, then completed as FAILED
    // with a comment — the timeline's other completed example (ahmed.benali's
    // Dérogation IP, above) is a plain SUCCESS, so both outcomes are visible.
    const rf = await requesterFields('sabrine.aloui');
    const req = await submitAs('sabrine.aloui', t['Accès VPN'], {
      ...rf, periodType: 'temporary', accessType: 'personalized',
      needs: 'Accès VPN pour un audit externe ponctuel.', applications: 'ERP, messagerie interne.',
    });
    await approveAs('sami.cherif', req.id);
    await approveAs('gd.poulina', req.id);
    await approveAs('it.dick', req.id, undefined, {
      tokenSerial: 'TK-774032', deviceSerial: 'MB-115587',
      periodStart: isoDate(daysAgo(8)), periodEnd: isoDate(daysFromNow(6)),
    });
    await approveAs('it.pgh', req.id);
    await startAs('fedi.kammoun', req.id);
    await completeAs('fedi.kammoun', req.id, 'FAILED', "Le poste de l'auditeur ne supportait pas le client VPN fourni — accès annulé.");
    await backdate(req.id, {
      submittedAt: daysAgo(9), assignedAt: daysAgo(9), startedAt: daysAgo(2), completedAt: hoursAgo(6),
      stepDates: [
        { order: 1, decidedAt: daysAgo(8) }, { order: 2, decidedAt: daysAgo(7) },
        { order: 3, decidedAt: daysAgo(6) }, { order: 4, decidedAt: daysAgo(5) },
      ],
    });
    created += 1;
  }

  // ── Accès VPN (EXTENDED) — the whole timeline in one request ────────────
  {
    // ines.ghariani: HX-3/ST-1 → manager nadia.ayari, real rule routes to
    // salma.trabelsi. One flagship scenario walking through nearly every
    // distinct timeline event this platform can produce, short of a
    // rejection: immediate auto-assignment at submission, a dispatcher
    // hand-off *while approval is still in progress* (reassignment isn't
    // gated on request status — only DRAFT/COMPLETED/REJECTED block it, see
    // requests.assignment.js's assignRequest — so this is a real mid-chain
    // hand-off, not simulated), all 4 EXTENDED approval steps (including IT
    // Dick's owned equipment fields), a first fulfillment attempt once fully
    // approved, a second dispatcher hand-off *mid-flight* (RESET event), a
    // second fulfillment attempt by that new assignee, and finally a FAILED
    // completion with a comment — everywhere else in this seed set only
    // shows one or two of these events at a time.
    const rf = await requesterFields('ines.ghariani');
    const req = await submitAs('ines.ghariani', t['Accès VPN'], {
      ...rf, periodType: 'temporary', accessType: 'personalized',
      needs: 'Accès VPN pour le suivi des expéditions et la coordination avec les entrepôts distants.',
      applications: 'WMS, ERP, messagerie interne.',
    });
    await approveAs('nadia.ayari', req.id);
    await approveAs('gd.poulina', req.id);
    // Reassigned here, between steps 2 and 3 — still SUBMITTED, not yet
    // APPROVED, so this is a plain reassignment (no RESET; that only fires
    // once fulfillment has actually started, see the mid-flight one below).
    await reassignAs('it.dick', req.id, await findUserId('anis.chaouch'));
    await approveAs('it.dick', req.id, undefined, {
      tokenSerial: 'TK-330198', deviceSerial: 'MB-774520',
      periodStart: isoDate(daysAgo(5)), periodEnd: isoDate(daysFromNow(14)),
    });
    await approveAs('it.pgh', req.id);
    await backdate(req.id, {
      submittedAt: daysAgo(10), assignedAt: daysAgo(10),
      stepDates: [
        { order: 1, decidedAt: daysAgo(9) }, { order: 2, decidedAt: daysAgo(8) },
        { order: 3, decidedAt: daysAgo(6) }, { order: 4, decidedAt: daysAgo(5) },
      ],
    });
    // The mid-approval reassignment (order 2) lands between step 2's and
    // step 3's backdated decidedAt — backdate() above only ever touches the
    // very first (order-1) assignment event, hence the dedicated call here.
    await backdateAssignmentEvent(req.id, 2, daysAgo(7));

    // Approved and started by anis.chaouch, then a burst of real activity
    // (left unbackdated, same as this seed set's other post-approval
    // reassignments): reassigned again mid-flight (RESET), started again,
    // then fails.
    await startAs('anis.chaouch', req.id);
    await reassignAs('it.pgh', req.id, await findUserId('rym.belhaj'));
    await startAs('rym.belhaj', req.id);
    await completeAs(
      'rym.belhaj', req.id, 'FAILED',
      "Le token fourni n'a pas pu être activé après plusieurs tentatives — accès abandonné, à ressoumettre après remplacement du matériel.",
    );
    created += 1;
  }

  // ── Self-approval (GD submitting their own request) ─────────────────────
  {
    // gd.poulina has no line manager by design — the LINE_MANAGER step
    // stands in as GD's own approver AND the GENERAL_DIRECTOR step resolves
    // to GD too (same person, real jobTitle match), so the whole 2-step
    // chain auto-approves at submission. accessHours is LINE_MANAGER-owned,
    // so GD also has to fill it in themselves (F12's self-matched-owner
    // banner) as part of the same submit-time form.
    const rf = await requesterFields('gd.poulina');
    const req = await submitAs('gd.poulina', t['Accès Internet'], {
      ...rf, requestKind: 'new', seniority: '8 ans',
      motifs: 'Accès direct pour supervision des outils de reporting du groupe.',
      accessHours: 'all_day',
    });
    await backdate(req.id, { submittedAt: hoursAgo(3), assignedAt: hoursAgo(3) });
    created += 1;
  }

  // ── Auto-unassignment via role change ────────────────────────────────────
  {
    // sami.cherif: HX-1/ST-5 — a site no other demo employee submits from
    // (see seed-catalog.js), so this stays the ONLY request karim.sassi ever
    // holds — demoting karim below can't sweep up any unrelated scenario.
    // Sami reports to GD (normal chain, not self-approval); once approved
    // and auto-assigned to karim (a disposable demo admin), karim is demoted
    // via a real role change — the cascade unassigns this request with
    // reason: 'ROLE_CHANGE', producing the "unassigned automatically — X
    // changed this person's role" timeline entry, without touching any of
    // the 4 real routing-rule admins.
    //
    // Idempotency: a previous run of this script already demoted karim and
    // deleted his rule — restore both first so a re-run can cleanly redo
    // the whole scenario instead of silently landing an unassigned request.
    const karimId = await findUserId('karim.sassi');
    const karimBefore = await prisma.user.findUnique({ where: { id: karimId }, select: { role: true } });
    if (!karimBefore.role.includes('IT_ADMINISTRATOR')) {
      await setRoleAs('it.dick', karimId, ['IT_ADMINISTRATOR'], { force: true });
      const dickCookie = await login('it.dick');
      await call('POST', '/assignment-rules', dickCookie, { subsidiary: 'HX-1', site: 'ST-5', assigneeUserId: karimId });
    }

    const rf = await requesterFields('sami.cherif');
    const req = await submitAs('sami.cherif', t['PC Portable'], {
      ...rf, marque: 'HP', configuration: 'Intel i5 / 8 Go RAM / 256 Go SSD',
      accessoires: 'Sacoche', serialNumber: 'HP-556213047', usageType: 'fixed',
    });
    // Sami's own chain: LINE_MANAGER and GENERAL_DIRECTOR both resolve to
    // GD (his real manager, and the real GD titleholder) — same person
    // approving two consecutive steps is fine (F13), just two calls.
    await approveAs('gd.poulina', req.id);
    await approveAs('gd.poulina', req.id);
    await backdate(req.id, {
      submittedAt: daysAgo(1), assignedAt: daysAgo(1),
      stepDates: [{ order: 1, decidedAt: hoursAgo(20) }, { order: 2, decidedAt: hoursAgo(15) }],
    });
    created += 1;

    await setRoleAs('it.dick', karimId, ['EMPLOYEE'], { force: true });
    console.log('  ✓ karim.sassi demoted (Admin → Employee) — auto-unassignment event recorded on the request above');
  }

  // ── Employee without a manager ───────────────────────────────────────────
  {
    // youssef.malek's only demo request (above) is a never-submitted draft,
    // so clearing his manager doesn't disturb anything already decided —
    // logging in as him now shows the "assign a line manager" submit block.
    const youssefId = await findUserId('youssef.malek');
    await clearManagerAs('it.dick', youssefId);
    console.log('  ✓ youssef.malek\'s manager cleared — submitting now blocks on NO_MANAGER_ASSIGNED');
  }

  // ── Employee with a deactivated manager ──────────────────────────────────
  {
    // Every approval nadia.ayari needs to make (emna/hamza/aymen/bilel above)
    // is already done by this point, so deactivating her now blocks emna's
    // *future* submissions (MANAGER_INACTIVE) without touching anything
    // she's already decided.
    const nadiaId = await findUserId('nadia.ayari');
    await setActiveAs('it.dick', nadiaId, false);
    console.log('  ✓ nadia.ayari deactivated — emna.sfaxi (her report) now blocks on MANAGER_INACTIVE');
  }

  console.log(`\n✅  ${created} demo requests created via the real API.`);
}

main()
  .catch((e) => { console.error('❌  Demo request seeding failed:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
