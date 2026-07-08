/**
 * Request Model — Prisma select shapes and query helpers for requests.
 */

import prisma from '../lib/prisma.js';
import { requestCategoryBriefSelect } from './request-category.model.js';

// ─── Select shapes ────────────────────────────────────────────────────────────

export const requestTypeListSelect = {
  id:                  true,
  name:                true,
  description:         true,
  approvalChainPreset: true,
  sortOrder:           true,
  isActive:            true,
  createdAt:           true,
  updatedAt:           true,
  category:            { select: requestCategoryBriefSelect },
};

export const requestTypeDetailSelect = {
  ...requestTypeListSelect,
  categoryId:   true,
  formTemplate: true,
};

const approverBriefSelect = {
  id:       true,
  fullName: true,
  jobTitle: true,
  role:     true,
};

export const approvalStepSelect = {
  id:        true,
  order:     true,
  stepType:  true,
  status:    true,
  comment:   true,
  decidedAt: true,
  approver:  { select: approverBriefSelect },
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
  requestType: { select: { id: true, name: true, category: { select: requestCategoryBriefSelect } } },
  requester:   { select: { id: true, fullName: true, department: true, subsidiary: true, site: true } },
  assignee:    { select: approverBriefSelect },
  approvalSteps: {
    select:  approvalStepListSelect,
    orderBy: { order: 'asc' },
  },
};

export const requestDetailSelect = {
  ...requestListSelect,
  description: true,
  formData:    true,
  requestType: { select: requestTypeDetailSelect },
  approvalSteps: {
    select:  approvalStepSelect,
    orderBy: { order: 'asc' },
  },
};

const typeOrder = [
  { category: { sortOrder: 'asc' } },
  { sortOrder: 'asc' },
  { name: 'asc' },
];

function buildTypeWhere({ activeOnly = true, categoryId, categorySlug } = {}) {
  const where = {};
  if (activeOnly) where.isActive = true;
  if (categoryId) where.categoryId = categoryId;
  if (categorySlug) where.category = { slug: categorySlug };
  return where;
}

// ─── Model API ────────────────────────────────────────────────────────────────

export const RequestModel = {
  findTypeById: (id) =>
    prisma.requestType.findUnique({
      where:  { id },
      select: requestTypeDetailSelect,
    }),

  findManyTypes: ({ activeOnly = true, categoryId, categorySlug } = {}) =>
    prisma.requestType.findMany({
      where:  buildTypeWhere({ activeOnly, categoryId, categorySlug }),
      select: requestTypeListSelect,
      orderBy: typeOrder,
    }),

  findById: (id) =>
    prisma.request.findUnique({
      where:  { id },
      select: requestDetailSelect,
    }),

  countTypes: ({ activeOnly = true, categoryId, categorySlug } = {}) =>
    prisma.requestType.count({
      where: buildTypeWhere({ activeOnly, categoryId, categorySlug }),
    }),

  countRequestsForType: (requestTypeId) =>
    prisma.request.count({ where: { requestTypeId } }),

  createType: (data) =>
    prisma.requestType.create({
      data,
      select: requestTypeDetailSelect,
    }),

  updateType: (id, data) =>
    prisma.requestType.update({
      where:  { id },
      data,
      select: requestTypeDetailSelect,
    }),

  deleteType: (id) =>
    prisma.requestType.delete({
      where:  { id },
      select: requestTypeDetailSelect,
    }),

  findManyRequests: ({ where, page, limit, orderBy } = {}) =>
    prisma.request.findMany({
      where,
      select: requestListSelect,
      orderBy: orderBy ?? { createdAt: 'desc' },
      ...((page && limit) ? { skip: (page - 1) * limit, take: limit } : {}),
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

  submitDraft: (id, { status, approvalSteps = [], assigneeId = undefined, assignedAt = undefined }) =>
    prisma.$transaction(async (tx) => {
      await tx.request.update({
        where: { id },
        data:  {
          status,
          submittedAt: new Date(),
          ...(assigneeId !== undefined && { assigneeId }),
          ...(assignedAt !== undefined && { assignedAt }),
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
        status: 'SUBMITTED',
        approvalSteps: {
          some: { status: 'PENDING', approverId },
        },
      },
      select: requestListSelect,
      orderBy: { submittedAt: 'desc' },
      ...((page && limit) ? { skip: (page - 1) * limit, take: limit } : {}),
    }),

  countPendingForApprover: (approverId) =>
    prisma.request.count({
      where: {
        status: 'SUBMITTED',
        approvalSteps: {
          some: { status: 'PENDING', approverId },
        },
      },
    }),

  processApproval: (requestId, approverId, comment) =>
    prisma.$transaction(async (tx) => {
      const request = await tx.request.findUnique({
        where: { id: requestId },
        select: {
          id:     true,
          status: true,
          approvalSteps: {
            select: { id: true, order: true, status: true, approverId: true },
            orderBy: { order: 'asc' },
          },
        },
      });

      if (!request) return { error: 'NOT_FOUND' };

      const pendingStep = request.approvalSteps.find((s) => s.status === 'PENDING');
      if (!pendingStep) return { error: 'NO_PENDING_STEP' };
      if (pendingStep.approverId !== approverId) return { error: 'NOT_CURRENT_APPROVER' };
      if (request.status !== 'SUBMITTED') return { error: 'INVALID_STATUS' };

      const now = new Date();
      await tx.approvalStep.update({
        where: { id: pendingStep.id },
        data:  {
          status:    'APPROVED',
          comment:   comment ?? null,
          decidedAt: now,
        },
      });

      const nextWaiting = request.approvalSteps.find((s) => s.status === 'WAITING');
      if (nextWaiting) {
        await tx.approvalStep.update({
          where: { id: nextWaiting.id },
          data:  { status: 'PENDING' },
        });
      } else {
        await tx.request.update({
          where: { id: requestId },
          data:  { status: 'APPROVED' },
        });
      }

      return tx.request.findUnique({
        where:  { id: requestId },
        select: requestDetailSelect,
      });
    }),

  processRejection: (requestId, approverId, comment) =>
    prisma.$transaction(async (tx) => {
      const request = await tx.request.findUnique({
        where: { id: requestId },
        select: {
          id:     true,
          status: true,
          approvalSteps: {
            select: { id: true, order: true, status: true, approverId: true },
            orderBy: { order: 'asc' },
          },
        },
      });

      if (!request) return { error: 'NOT_FOUND' };

      const pendingStep = request.approvalSteps.find((s) => s.status === 'PENDING');
      if (!pendingStep) return { error: 'NO_PENDING_STEP' };
      if (pendingStep.approverId !== approverId) return { error: 'NOT_CURRENT_APPROVER' };
      if (request.status !== 'SUBMITTED') return { error: 'INVALID_STATUS' };

      const now = new Date();
      await tx.approvalStep.update({
        where: { id: pendingStep.id },
        data:  {
          status:    'REJECTED',
          comment,
          decidedAt: now,
        },
      });

      const waitingIds = request.approvalSteps
        .filter((s) => s.status === 'WAITING')
        .map((s) => s.id);

      if (waitingIds.length > 0) {
        await tx.approvalStep.updateMany({
          where: { id: { in: waitingIds } },
          data:  { status: 'SKIPPED' },
        });
      }

      await tx.request.update({
        where: { id: requestId },
        data:  { status: 'REJECTED' },
      });

      return tx.request.findUnique({
        where:  { id: requestId },
        select: requestDetailSelect,
      });
    }),
};
