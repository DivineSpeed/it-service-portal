/**
 * Request Model — Prisma select shapes and query helpers for requests.
 */

import prisma from '../../lib/storage/prisma.js';
import { requestCategoryBriefSelect } from './request-category.model.js';
import { requestTypeDetailSelect } from './request-type.model.js';
import { toPrismaPage } from '../../lib/pagination.js';
import { REQUEST_STATUS, APPROVAL_STEP_STATUS } from '../../lib/constants.js';

// ─── Select shapes ────────────────────────────────────────────────────────────

const approverBriefSelect = {
  id:       true,
  fullName: true,
  jobTitle: true,
  role:     true,
};

// Trailer/PDF-only — carries `cin` for the printed sign-off block's masked-CIN
// line. Deliberately not folded into approverBriefSelect (reused by
// `assignee` and other list-context selects that have no business exposing a
// CIN) — this select only ever feeds requestDetailSelect's approvalSteps.
const trailerApproverSelect = {
  ...approverBriefSelect,
  cin: true,
};

export const approvalStepSelect = {
  id:             true,
  order:          true,
  stepType:       true,
  status:         true,
  comment:        true,
  decidedAt:      true,
  signatureImage: true,
  approver:       { select: trailerApproverSelect },
};

const approvalStepListSelect = {
  id:        true,
  order:     true,
  stepType:  true,
  status:    true,
  decidedAt: true,
  approver:  { select: { id: true, fullName: true, jobTitle: true } },
};

export const assignmentEventSelect = {
  id:         true,
  order:      true,
  assignedAt: true,
  reason:     true,
  assignee:   { select: { id: true, fullName: true } },
  assignedBy: { select: { id: true, fullName: true } },
};

export const progressEventSelect = {
  id:         true,
  order:      true,
  type:       true,
  occurredAt: true,
  outcome:    true,
  comment:    true,
  actor:      { select: { id: true, fullName: true } },
};

export const requestListSelect = {
  id:          true,
  title:       true,
  status:      true,
  submittedAt: true,
  assignedAt:  true,
  startedAt:   true,
  completedAt: true,
  createdAt:   true,
  updatedAt:   true,
  requestType: {
    select: {
      id: true,
      name: true,
      isActive: true,
      category: { select: requestCategoryBriefSelect },
    },
  },
  requester:   { select: { id: true, fullName: true, department: true, subsidiary: true, site: true } },
  assignee:    { select: approverBriefSelect },
  approvalSteps: {
    select:  approvalStepListSelect,
    orderBy: { order: 'asc' },
  },
};

export const requestDetailSelect = {
  ...requestListSelect,
  description:            true,
  formData:               true,
  templateVersion:        true,
  templateSnapshot:       true,
  employeeSignatureImage: true,
  pdfPath:                true,
  pdfGeneratedAt:         true,
  // Overrides requestListSelect's requester shape — adds jobTitle/cin for the
  // trailer's "Role | Job Title" and masked-CIN lines. Detail-view-only,
  // same reasoning as trailerApproverSelect above (not exposed in list rows).
  requester: {
    select: {
      id: true, fullName: true, department: true, subsidiary: true, site: true,
      jobTitle: true, cin: true,
    },
  },
  requestType: { select: requestTypeDetailSelect },
  approvalSteps: {
    select:  approvalStepSelect,
    orderBy: { order: 'asc' },
  },
  assignmentEvents: {
    select:  assignmentEventSelect,
    orderBy: { order: 'asc' },
  },
  progressEvents: {
    select:  progressEventSelect,
    orderBy: { order: 'asc' },
  },
};

/** Shared where-clause builder for the "requests where I'm an approver"
 * queries (pending-approval inbox, decided-approval history) — same search
 * (title or type name) and optional status filter in both, only the step
 * statuses being matched (and whether the overall request status is fixed
 * to SUBMITTED) differ. */
function buildApproverWhere({ approverId, stepStatuses, fixedStatus, search, status, statuses }) {
  const where = {
    approvalSteps: { some: { approverId, status: { in: stepStatuses } } },
  };

  if (fixedStatus) where.status = fixedStatus;
  else if (statuses?.length) where.status = { in: statuses };
  else if (status) where.status = status;

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { requestType: { name: { contains: search, mode: 'insensitive' } } },
      { requester: { fullName: { contains: search, mode: 'insensitive' } } },
    ];
  }

  return where;
}

/** Same status/search filter as buildApproverWhere's fragment, shaped for
 * nesting under ApprovalStep.request instead of being the top-level Request
 * where clause — used by findDecidedForApprover's decidedAt-sort path below. */
function buildRequestMatchFragment({ search, status, statuses }) {
  const where = {};
  if (statuses?.length) where.status = { in: statuses };
  else if (status) where.status = status;

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { requestType: { name: { contains: search, mode: 'insensitive' } } },
      { requester: { fullName: { contains: search, mode: 'insensitive' } } },
    ];
  }

  return where;
}

// ─── Model API ────────────────────────────────────────────────────────────────

export const RequestModel = {
  findById: (id) =>
    prisma.request.findUnique({
      where:  { id },
      select: requestDetailSelect,
    }),

  countRequestsForType: (requestTypeId) =>
    prisma.request.count({ where: { requestTypeId } }),

  findManyRequests: ({ where, page, limit, orderBy } = {}) =>
    prisma.request.findMany({
      where,
      select: requestListSelect,
      orderBy: orderBy ?? { createdAt: 'desc' },
      ...toPrismaPage({ page, limit }),
    }),

  countRequests: (where) =>
    prisma.request.count({ where }),

  createRequest: (data, approvalSteps = []) =>
    prisma.$transaction(async (tx) => {
      const request = await tx.request.create({
        data,
        select: requestDetailSelect,
      });

      if (approvalSteps.length > 0) {
        await tx.approvalStep.createMany({
          data: approvalSteps.map((step) => ({
            requestId:      request.id,
            order:          step.order,
            stepType:       step.stepType,
            approverId:     step.approverId,
            status:         step.status,
            decidedAt:      step.decidedAt ?? null,
            comment:        step.comment ?? null,
            signatureImage: step.signatureImage ?? null,
          })),
        });
      }

      // The one automatic (assignedById: null), rule-based assignment made
      // at submission time — the first entry in this request's assignment
      // history, if routing actually resolved an assignee.
      if (data.assigneeId) {
        await tx.requestAssignmentEvent.create({
          data: {
            requestId:  request.id,
            order:      1,
            assignedAt: data.assignedAt ?? new Date(),
            assigneeId: data.assigneeId,
          },
        });
      }

      return tx.request.findUnique({
        where:  { id: request.id },
        select: requestDetailSelect,
      });
    }),

  updateRequest: (id, data) =>
    prisma.request.update({
      where:  { id },
      data,
      select: requestDetailSelect,
    }),

  /** Records a manual dispatcher (re)assignment/unassignment as a new
   * history entry — `assignedById` set (unlike the automatic rule-based
   * entry `createRequest`/`submitDraft` write, which leaves it null) so the
   * timeline/audit trail can tell the two apart.
   *
   * Self-healing backfill (8N/N11 follow-up): a request can reach this point
   * with a real `assigneeId` but zero history rows — e.g. seed/demo fixtures
   * that set `assigneeId` directly via `prisma.request.create()`, bypassing
   * `createRequest`/`submitDraft`'s own event-writing. Without this, the
   * first ever call here would land as order:1 itself, making the *new*
   * change look like the original assignment and silently erasing the real
   * one from the timeline. So when there's no history yet but the request
   * already has a real assignee, synthesize the missing "how it originally
   * got assigned" entry first (using the request's own current
   * assigneeId/assignedAt, assignedById left null — unknown/legacy origin,
   * same as an automatic rule-based assignment reads), then record the real
   * change after it. This is the only place that needs it — every future
   * call for the same request will find real history and skip it. */
  addAssignmentEvent: async (requestId, { assigneeId, assignedById, reason }) => {
    const [lastEvent, request] = await Promise.all([
      prisma.requestAssignmentEvent.findFirst({
        where:   { requestId },
        orderBy: { order: 'desc' },
        select:  { order: true },
      }),
      prisma.request.findUnique({
        where:  { id: requestId },
        select: { assigneeId: true, assignedAt: true },
      }),
    ]);

    let nextOrder = (lastEvent?.order ?? 0) + 1;

    if (!lastEvent && request?.assigneeId) {
      await prisma.requestAssignmentEvent.create({
        data: {
          requestId,
          order:       nextOrder,
          assigneeId:  request.assigneeId,
          assignedAt:  request.assignedAt ?? undefined,
          assignedById: null,
        },
      });
      nextOrder += 1;
    }

    return prisma.requestAssignmentEvent.create({
      data: {
        requestId,
        order:      nextOrder,
        assigneeId,
        assignedById,
        reason: reason ?? null,
      },
    });
  },

  /** Records a STARTED/COMPLETED/RESET fulfillment-progress transition as a
   * new immutable history entry — called before any status/startedAt update
   * so the returned detail payload reflects it (same order-of-operations
   * requirement as addAssignmentEvent). */
  addProgressEvent: async (requestId, { type, actorId, outcome, comment }) => {
    const lastEvent = await prisma.requestProgressEvent.findFirst({
      where:   { requestId },
      orderBy: { order: 'desc' },
      select:  { order: true },
    });
    return prisma.requestProgressEvent.create({
      data: {
        requestId,
        order: (lastEvent?.order ?? 0) + 1,
        type,
        actorId,
        outcome: outcome ?? null,
        comment: comment ?? null,
      },
    });
  },

  submitDraft: (id, { status, approvalSteps = [], assigneeId = undefined, assignedAt = undefined, formData = undefined, employeeSignatureImage = undefined, submittedAt = new Date() }) =>
    prisma.$transaction(async (tx) => {
      await tx.request.update({
        where: { id },
        data:  {
          status,
          submittedAt,
          ...(assigneeId !== undefined && { assigneeId }),
          ...(assignedAt !== undefined && { assignedAt }),
          ...(formData !== undefined && { formData }),
          ...(employeeSignatureImage !== undefined && { employeeSignatureImage }),
        },
      });

      if (approvalSteps.length > 0) {
        await tx.approvalStep.createMany({
          data: approvalSteps.map((step) => ({
            requestId:      id,
            order:          step.order,
            stepType:       step.stepType,
            approverId:     step.approverId,
            status:         step.status,
            decidedAt:      step.decidedAt ?? null,
            comment:        step.comment ?? null,
            signatureImage: step.signatureImage ?? null,
          })),
        });
      }

      // Same rationale as createRequest — the one automatic assignment made
      // at submission time.
      if (assigneeId) {
        await tx.requestAssignmentEvent.create({
          data: {
            requestId:  id,
            order:      1,
            assignedAt: assignedAt ?? new Date(),
            assigneeId,
          },
        });
      }

      return tx.request.findUnique({
        where:  { id },
        select: requestDetailSelect,
      });
    }),

  findPendingForApprover: ({ approverId, page, limit, search }) =>
    prisma.request.findMany({
      where: buildApproverWhere({
        fixedStatus: REQUEST_STATUS.SUBMITTED,
        stepStatuses: [APPROVAL_STEP_STATUS.PENDING],
        approverId, search,
      }),
      select: requestListSelect,
      orderBy: { submittedAt: 'desc' },
      ...toPrismaPage({ page, limit }),
    }),

  countPendingForApprover: ({ approverId, search }) =>
    prisma.request.count({
      where: buildApproverWhere({
        fixedStatus: REQUEST_STATUS.SUBMITTED,
        stepStatuses: [APPROVAL_STEP_STATUS.PENDING],
        approverId, search,
      }),
    }),

  // Requests this approver has personally decided (approved or rejected their
  // own step) — regardless of the request's current overall status, and
  // regardless of what happens later in the chain. Distinct from
  // findPendingForApprover, which only ever looks at their still-open step.
  //
  // `decidedAt` lives on the approver's own ApprovalStep row, not on Request,
  // so sorting by it can't be a plain `orderBy` on a Request.findMany — this
  // anchors the query at ApprovalStep instead (still selecting the full
  // Request payload through the relation) whenever that sort is requested.
  // `distinct: ['requestId']` guards against a request ever appearing twice
  // if the same approver somehow matched more than one step on it.
  findDecidedForApprover: async ({
    approverId, page, limit, search, status, statuses, sortBy, sortOrder,
  }) => {
    const order = sortOrder === 'asc' ? 'asc' : 'desc';

    if (sortBy === 'decidedAt') {
      const steps = await prisma.approvalStep.findMany({
        where: {
          approverId,
          status:  { in: [APPROVAL_STEP_STATUS.APPROVED, APPROVAL_STEP_STATUS.REJECTED] },
          request: buildRequestMatchFragment({ search, status, statuses }),
        },
        distinct: ['requestId'],
        orderBy: { decidedAt: order },
        select: { request: { select: requestListSelect } },
        ...toPrismaPage({ page, limit }),
      });
      return steps.map((s) => s.request);
    }

    return prisma.request.findMany({
      where: buildApproverWhere({
        stepStatuses: [APPROVAL_STEP_STATUS.APPROVED, APPROVAL_STEP_STATUS.REJECTED],
        approverId, search, status, statuses,
      }),
      select: requestListSelect,
      orderBy: { submittedAt: order },
      ...toPrismaPage({ page, limit }),
    });
  },

  countDecidedForApprover: ({ approverId, search, status, statuses }) =>
    prisma.request.count({
      where: buildApproverWhere({
        stepStatuses: [APPROVAL_STEP_STATUS.APPROVED, APPROVAL_STEP_STATUS.REJECTED],
        approverId, search, status, statuses,
      }),
    }),

  // ─── Approval workflow primitives ────────────────────────────────────────────
  // Single-purpose Prisma calls only — the approve/reject decision logic (which
  // step advances, whether the request transitions) lives in
  // modules/requests/service/requests.approval.js, not here.

  runInTransaction: (fn) => prisma.$transaction(fn),

  getApprovalSnapshot: (tx, requestId) =>
    tx.request.findUnique({
      where: { id: requestId },
      select: {
        id:              true,
        status:          true,
        requesterId:     true,
        formData:        true,
        templateSnapshot: true,
        approvalSteps: {
          select: { id: true, order: true, stepType: true, status: true, approverId: true },
          orderBy: { order: 'asc' },
        },
      },
    }),

  markStepDecision: (tx, stepId, status, comment, signatureImage = null) =>
    tx.approvalStep.update({
      where: { id: stepId },
      data:  { status, comment, decidedAt: new Date(), signatureImage },
    }),

  updateFormDataTx: (tx, requestId, formData) =>
    tx.request.update({ where: { id: requestId }, data: { formData } }),

  markStepPending: (tx, stepId) =>
    tx.approvalStep.update({
      where: { id: stepId },
      data:  { status: APPROVAL_STEP_STATUS.PENDING },
    }),

  skipSteps: (tx, stepIds) =>
    tx.approvalStep.updateMany({
      where: { id: { in: stepIds } },
      data:  { status: APPROVAL_STEP_STATUS.SKIPPED },
    }),

  markRequestStatus: (tx, requestId, status) =>
    tx.request.update({
      where: { id: requestId },
      data:  { status },
    }),

  findByIdTx: (tx, requestId) =>
    tx.request.findUnique({
      where:  { id: requestId },
      select: requestDetailSelect,
    }),
};
