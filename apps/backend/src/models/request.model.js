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
  id:       true,
  order:    true,
  stepType: true,
  status:   true,
  approver: { select: { id: true, fullName: true, jobTitle: true } },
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
            requestId:  request.id,
            order:      step.order,
            stepType:   step.stepType,
            approverId: step.approverId,
            status:     step.status,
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
            requestId:  id,
            order:      step.order,
            stepType:   step.stepType,
            approverId: step.approverId,
            status:     step.status,
          })),
        });
      }

      return tx.request.findUnique({
        where:  { id },
        select: requestDetailSelect,
      });
    }),

  findPendingForApprover: ({ approverId, page, limit }) =>
    prisma.request.findMany({
      where: {
        status: REQUEST_STATUS.SUBMITTED,
        approvalSteps: {
          some: { status: APPROVAL_STEP_STATUS.PENDING, approverId },
        },
      },
      select: requestListSelect,
      orderBy: { submittedAt: 'desc' },
      ...toPrismaPage({ page, limit }),
    }),

  countPendingForApprover: (approverId) =>
    prisma.request.count({
      where: {
        status: REQUEST_STATUS.SUBMITTED,
        approvalSteps: {
          some: { status: APPROVAL_STEP_STATUS.PENDING, approverId },
        },
      },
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
