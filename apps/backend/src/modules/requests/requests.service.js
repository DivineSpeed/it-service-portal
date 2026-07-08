/**
 * Requests Service — create, draft, submit, and list employee requests.
 */

import { RequestModel } from '../../models/request.model.js';
import { RequestAssignmentRuleModel } from '../../models/request-assignment-rule.model.js';
import { UserModel } from '../../models/user.model.js';
import { writeAuditLog } from '../../lib/audit.js';
import { validateFormData } from '../../lib/form-template.js';
import { assertCanSubmitRequests, buildApprovalSteps } from '../../lib/approval-chain.js';
import { AUDIT_ACTIONS, ENTITY_TYPES, APPROVAL_CHAIN_PRESETS, DISPATCHER_TITLE, REQUEST_SORT_FIELDS } from '../../lib/constants.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { ROLES } from '../../lib/roles.js';

async function requireRequest(id) {
  const request = await RequestModel.findById(id);
  if (!request) {
    throw createError(404, 'Request not found', ERROR_CODES.REQUEST_NOT_FOUND);
  }
  return request;
}

async function requireActiveType(requestTypeId) {
  const type = await RequestModel.findTypeById(requestTypeId);
  if (!type || !type.isActive) {
    throw createError(404, 'Request type not found', ERROR_CODES.REQUEST_TYPE_NOT_FOUND);
  }
  return type;
}

async function requireRequester(userId) {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);
  }
  return user;
}

function canViewRequest(user, request) {
  if (user.role === ROLES.IT_ADMINISTRATOR) {
    if (isDispatcher(user)) return request.status !== 'DRAFT';
    if (request.assignee?.id === user.id && request.status !== 'DRAFT') return true;
  }
  if (request.requester.id === user.id) return true;
  return request.approvalSteps?.some((step) => step.approver.id === user.id) ?? false;
}

function resolveSubmitStatus(preset) {
  return preset === APPROVAL_CHAIN_PRESETS.NONE ? 'APPROVED' : 'SUBMITTED';
}

function isDispatcher(user) {
  return (user?.jobTitle ?? '') === DISPATCHER_TITLE;
}

function assertHasRoutingInfo(user) {
  if (!user?.subsidiary || !user?.site) {
    throw createError(
      400,
      'Subsidiary and site must be set on your account before you can submit requests',
      ERROR_CODES.ROUTING_INFO_MISSING,
    );
  }
}

async function resolveAssigneeId(requester) {
  const rule = await RequestAssignmentRuleModel.findMatch({
    subsidiary: requester.subsidiary,
    site:       requester.site,
  });
  return rule?.assignee?.id ?? null;
}

async function persistSubmittedRequest({ type, requester, title, description, formData }) {
  assertCanSubmitRequests(requester);
  assertHasRoutingInfo(requester);
  validateFormData(type.formTemplate, formData);

  const approvalSteps = await buildApprovalSteps(type.approvalChainPreset, requester);
  const status = resolveSubmitStatus(type.approvalChainPreset);
  const now = new Date();
  let assigneeId = null;
  let assignedAt = null;

  // Auto-assign only when the request skips approval (NONE preset → APPROVED).
  if (status === 'APPROVED') {
    assigneeId = await resolveAssigneeId(requester);
    assignedAt = assigneeId ? now : null;
  }

  return RequestModel.createRequest(
    {
      title:         title ?? type.name,
      description:   description ?? null,
      status,
      formData,
      submittedAt:   now,
      requesterId:   requester.id,
      requestTypeId: type.id,
      assigneeId,
      assignedAt,
    },
    approvalSteps,
  );
}

function buildRequestOrderBy(sortBy = 'submittedAt', sortOrder = 'desc') {
  const field = REQUEST_SORT_FIELDS.includes(sortBy) ? sortBy : 'submittedAt';
  const order = sortOrder === 'asc' ? 'asc' : 'desc';
  return { [field]: order };
}

export async function listRequests(
  user,
  {
    page,
    limit,
    status,
    statuses,
    search,
    q,
    requestTypeId,
    categorySlug,
    assigneeId,
    unassigned,
    subsidiary,
    site,
    sortBy,
    sortOrder,
    submittedFrom,
    submittedTo,
  } = {},
) {
  const where = {};

  // Employee/Manager: own requests only
  // IT Admin:
  //   - Dispatcher sees all non-draft requests
  //   - Regular IT admin sees assigned non-draft requests only
  if (user.role === ROLES.IT_ADMINISTRATOR) {
    where.NOT = { status: 'DRAFT' };
    if (!isDispatcher(user)) {
      where.assigneeId = user.id;
    }
  } else {
    where.requesterId = user.id;
  }

  const resolvedSearch = (search ?? q)?.trim();
  if (resolvedSearch) {
    where.title = { contains: resolvedSearch, mode: 'insensitive' };
  }

  if (requestTypeId) where.requestTypeId = requestTypeId;
  if (categorySlug) where.requestType = { category: { slug: categorySlug } };

  if (status) where.status = status;
  if (statuses?.length) where.status = { in: statuses };

  if (subsidiary || site) {
    where.requester = {
      ...(subsidiary && { subsidiary }),
      ...(site && { site }),
    };
  }

  // Assignee filtering is meaningful only for IT admins, and only dispatcher can
  // query unassigned / arbitrary assignees. For regular IT admin it's always self.
  if (user.role === ROLES.IT_ADMINISTRATOR && isDispatcher(user)) {
    if (unassigned === true) where.assigneeId = null;
    else if (assigneeId) where.assigneeId = assigneeId;
  }

  if (submittedFrom || submittedTo) {
    where.submittedAt = {
      ...(submittedFrom && { gte: new Date(submittedFrom) }),
      ...(submittedTo && { lte: new Date(submittedTo) }),
    };
  }

  const orderBy = buildRequestOrderBy(sortBy, sortOrder);

  const [requests, total] = await Promise.all([
    RequestModel.findManyRequests({ where, page, limit, orderBy }),
    RequestModel.countRequests(where),
  ]);

  return { requests, total, page, limit };
}

export async function getRequestById(id, user) {
  const request = await requireRequest(id);
  if (!canViewRequest(user, request)) {
    throw createError(403, 'Insufficient permissions');
  }
  return request;
}

export async function createRequest(data, user) {
  const type = await requireActiveType(data.requestTypeId);
  const requester = await requireRequester(user.id);

  if (data.submit) {
    const request = await persistSubmittedRequest({
      type,
      requester,
      title:       data.title,
      description: data.description,
      formData:    data.formData,
    });

    await writeAuditLog({
      action:     AUDIT_ACTIONS.REQUEST_SUBMITTED,
      entityType: ENTITY_TYPES.REQUEST,
      entityId:   request.id,
      detailsKey: 'requestSubmitted',
      detailsParams: { title: request.title, typeName: type.name },
      userId:     user.id,
    });

    return request;
  }

  validateFormData(type.formTemplate, data.formData, { partial: true });

  const request = await RequestModel.createRequest({
    title:         data.title ?? type.name,
    description:   data.description ?? null,
    status:        'DRAFT',
    formData:      data.formData,
    requesterId:   user.id,
    requestTypeId: type.id,
  });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_CREATED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   request.id,
    detailsKey: 'requestCreated',
    detailsParams: { title: request.title, typeName: type.name },
    userId:     user.id,
  });

  return request;
}

export async function updateRequest(id, data, user) {
  const request = await requireRequest(id);

  if (request.requester.id !== user.id) {
    throw createError(403, 'Only the request owner can update this request');
  }

  if (request.status !== 'DRAFT') {
    throw createError(
      409,
      'Only draft requests can be updated',
      ERROR_CODES.INVALID_STATUS_TRANSITION,
    );
  }

  const type = await requireActiveType(request.requestType.id);

  if (data.formData) {
    validateFormData(type.formTemplate, data.formData, { partial: true });
  }

  const updated = await RequestModel.updateRequest(id, {
    ...(data.title !== undefined && { title: data.title }),
    ...(data.description !== undefined && { description: data.description }),
    ...(data.formData !== undefined && { formData: data.formData }),
  });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_CREATED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: 'requestDraftUpdated',
    detailsParams: { title: updated.title },
    userId:     user.id,
  });

  return updated;
}

export async function submitRequest(id, user) {
  const request = await requireRequest(id);

  if (request.requester.id !== user.id) {
    throw createError(403, 'Only the request owner can submit this request');
  }

  if (request.status !== 'DRAFT') {
    throw createError(
      409,
      'Only draft requests can be submitted',
      ERROR_CODES.INVALID_STATUS_TRANSITION,
    );
  }

  const type = await requireActiveType(request.requestType.id);
  const requester = await requireRequester(user.id);

  assertCanSubmitRequests(requester);
  assertHasRoutingInfo(requester);
  validateFormData(type.formTemplate, request.formData ?? {});

  const approvalSteps = await buildApprovalSteps(type.approvalChainPreset, requester);
  const status = resolveSubmitStatus(type.approvalChainPreset);
  const now = new Date();
  let assigneeId = null;
  let assignedAt = null;

  if (status === 'APPROVED') {
    assigneeId = await resolveAssigneeId(requester);
    assignedAt = assigneeId ? now : null;
  }

  const updated = await RequestModel.submitDraft(id, {
    status, approvalSteps, assigneeId, assignedAt,
  });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_SUBMITTED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: 'requestSubmitted',
    detailsParams: { title: updated.title, typeName: type.name },
    userId:     user.id,
  });

  return updated;
}

function mapApprovalError(result) {
  switch (result?.error) {
    case 'NOT_FOUND':
      throw createError(404, 'Request not found', ERROR_CODES.REQUEST_NOT_FOUND);
    case 'NOT_CURRENT_APPROVER':
      throw createError(
        403,
        'You are not the current approver for this request',
        ERROR_CODES.NOT_CURRENT_APPROVER,
      );
    case 'NO_PENDING_STEP':
    case 'INVALID_STATUS':
      throw createError(
        409,
        'This action is not allowed for the current request status',
        ERROR_CODES.INVALID_STATUS_TRANSITION,
      );
    default:
      return result;
  }
}

export async function listPendingApprovals(user, { page, limit } = {}) {
  const [requests, total] = await Promise.all([
    RequestModel.findPendingForApprover({ approverId: user.id, page, limit }),
    RequestModel.countPendingForApprover(user.id),
  ]);

  return { requests, total, page, limit };
}

export async function approveRequest(id, { comment }, user) {
  const request = await requireRequest(id);
  if (!canViewRequest(user, request)) {
    throw createError(403, 'Insufficient permissions');
  }

  let updated = mapApprovalError(
    await RequestModel.processApproval(id, user.id, comment ?? null),
  );

  if (updated.status === 'APPROVED' && !updated.assignee) {
    const assigneeId = await resolveAssigneeId(updated.requester);
    if (assigneeId) {
      updated = await RequestModel.updateRequest(id, {
        assigneeId,
        assignedAt: new Date(),
      });
    }
  }

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_APPROVED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: 'requestApproved',
    detailsParams: { title: updated.title },
    userId:     user.id,
  });

  return updated;
}

export async function rejectRequest(id, { comment }, user) {
  const request = await requireRequest(id);
  if (!canViewRequest(user, request)) {
    throw createError(403, 'Insufficient permissions');
  }

  const updated = mapApprovalError(
    await RequestModel.processRejection(id, user.id, comment),
  );

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_REJECTED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: 'requestRejected',
    detailsParams: { title: updated.title, comment },
    userId:     user.id,
  });

  return updated;
}

async function requireItAdminAssignee(id) {
  if (!id) {
    throw createError(400, 'Assignee user id is required');
  }
  const user = await requireRequester(id);
  if (user.role !== ROLES.IT_ADMINISTRATOR) {
    throw createError(400, 'Assignee must be an IT admin');
  }
  return user;
}

function assertDispatcher(user) {
  if (!isDispatcher(user)) {
    throw createError(403, 'Insufficient permissions');
  }
}

function assertAssignedActor(user, request) {
  if (request.assignee?.id !== user.id) {
    throw createError(403, 'Only the assigned IT admin can perform this action');
  }
}

export async function assignRequest(id, { assigneeUserId }, user) {
  assertDispatcher(user);
  const request = await requireRequest(id);

  if (request.status === 'DRAFT' || request.status === 'COMPLETED') {
    throw createError(
      409,
      'This action is not allowed for the current request status',
      ERROR_CODES.INVALID_STATUS_TRANSITION,
    );
  }

  let assignee = null;
  if (assigneeUserId) {
    assignee = await requireItAdminAssignee(assigneeUserId);
  }

  const now = new Date();
  const updated = await RequestModel.updateRequest(id, {
    assigneeId: assigneeUserId,
    assignedAt: assigneeUserId ? now : null,
  });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_STARTED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: assigneeUserId ? 'requestAssigned' : 'requestUnassigned',
    detailsParams: {
      title:        updated.title,
      assigneeName: assignee?.fullName ?? null,
    },
    userId:     user.id,
  });

  return updated;
}

export async function startRequest(id, user) {
  const request = await requireRequest(id);

  if (request.status !== 'APPROVED') {
    throw createError(
      409,
      'This action is not allowed for the current request status',
      ERROR_CODES.INVALID_STATUS_TRANSITION,
    );
  }

  assertAssignedActor(user, request);

  const updated = await RequestModel.updateRequest(id, {
    status:    'IN_PROGRESS',
    startedAt: new Date(),
  });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_STARTED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: 'requestStarted',
    detailsParams: { title: updated.title },
    userId:     user.id,
  });

  return updated;
}

export async function completeRequest(id, user) {
  const request = await requireRequest(id);

  if (request.status !== 'IN_PROGRESS') {
    throw createError(
      409,
      'This action is not allowed for the current request status',
      ERROR_CODES.INVALID_STATUS_TRANSITION,
    );
  }

  assertAssignedActor(user, request);

  const updated = await RequestModel.updateRequest(id, {
    status:      'COMPLETED',
    completedAt: new Date(),
  });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_COMPLETED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: 'requestCompleted',
    detailsParams: { title: updated.title },
    userId:     user.id,
  });

  return updated;
}
