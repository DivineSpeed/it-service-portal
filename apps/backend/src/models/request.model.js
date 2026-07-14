/**
 * Request Model — Prisma select shapes and query helpers for requests.
 */

import prisma from '../lib/prisma.js';
import { requestCategoryBriefSelect } from './request-category.model.js';
import { requestTypeDetailSelect } from './request-type.model.js';
import { toPrismaPage } from '../lib/pagination.js';
import { REQUEST_STATUS, APPROVAL_STEP_STATUS } from '../lib/constants.js';

// ─── Select shapes ────────────────────────────────────────────────────────────

const approverBriefSelect = {
  id:       true,
  fullName: true,
  jobTitle: true,
  role:     true,
};

export const approvalStepSelect = {
  id:             true,
  order:          true,
  stepType:       true,
  status:         true,
  comment:        true,
  decidedAt:      true,
  signatureImage: true,
  approver:       { select: approverBriefSelect },
};

const approvalStepListSelect = {
  id:        true,
  order:     true,
  stepType:  true,
  status:    true,
  decidedAt: true,
  approver:  { select: { id: true, fullName: true, jobTitle: true } },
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
  requestType: { select: requestTypeDetailSelect },
  approvalSteps: {
    select:  approvalStepSelect,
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

  submitDraft: (id, { status, approvalSteps = [], assigneeId = undefined, assignedAt = undefined, formData = undefined, employeeSignatureImage = undefined }) =>
    prisma.$transaction(async (tx) => {
      await tx.request.update({
        where: { id },
        data:  {
          status,
          submittedAt: new Date(),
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
  findDecidedForApprover: ({ approverId, page, limit, search, status, statuses }) =>
    prisma.request.findMany({
      where: buildApproverWhere({
        stepStatuses: [APPROVAL_STEP_STATUS.APPROVED, APPROVAL_STEP_STATUS.REJECTED],
        approverId, search, status, statuses,
      }),
      select: requestListSelect,
      orderBy: { submittedAt: 'desc' },
      ...toPrismaPage({ page, limit }),
    }),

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
  // modules/requests/requests.approval.js, not here.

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
