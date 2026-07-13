/**
 * Requests Service — create, draft, submit, and list employee requests.
 *
 * Approve/reject and assignment/fulfillment actions live in
 * requests.approval.js / requests.assignment.js and are re-exported here so
 * the controller has a single import source.
 */

import { RequestModel } from '../../models/request.model.js';
import { RequestTypeModel } from '../../models/request-type.model.js';
import { writeAuditLog } from '../../lib/audit.js';
import { validateFormData, filterFormDataByOwner, applyComputedFields } from '../../lib/tiptap-template.js';
import { assertCanSubmitRequests, buildApprovalSteps, resolveFieldOwners } from '../../lib/approval-chain.js';
import { snapshotUserSignature } from '../signatures/signatures.service.js';
import { AUDIT_ACTIONS, ENTITY_TYPES, APPROVAL_CHAIN_PRESETS, REQUEST_SORT_FIELDS, REQUEST_STATUS, FIELD_OWNERS } from '../../lib/constants.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { ROLES } from '../../lib/roles.js';
import { isDispatcher, canViewRequest } from './requests.authz.js';
import { requireRequest, requireRequester, resolveAssigneeId, finalizePdfForRequest } from './requests.helpers.js';
import { getObjectStream } from '../../lib/object-storage.js';

const PDF_ELIGIBLE_STATUSES = [REQUEST_STATUS.APPROVED, REQUEST_STATUS.IN_PROGRESS, REQUEST_STATUS.COMPLETED];

async function requireActiveType(requestTypeId) {
  const type = await RequestTypeModel.findById(requestTypeId);
  if (!type || !type.isActive) {
    throw createError(404, 'Request type not found', ERROR_CODES.REQUEST_TYPE_NOT_FOUND);
  }
  return type;
}

function resolveSubmitStatus(preset) {
  return preset === APPROVAL_CHAIN_PRESETS.NONE ? REQUEST_STATUS.APPROVED : REQUEST_STATUS.SUBMITTED;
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

async function persistSubmittedRequest({ type, requester, title, description, formData }) {
  assertCanSubmitRequests(requester);
  assertHasRoutingInfo(requester);

  const approvalSteps = await buildApprovalSteps(type.approvalChainPreset, requester);
  const fieldOwners = resolveFieldOwners({ requesterId: requester.id, approvalSteps });
  const ownedFormData = applyComputedFields(
    type.formTemplate,
    filterFormDataByOwner(type.formTemplate, formData, fieldOwners, requester.id),
  );
  validateFormData(type.formTemplate, ownedFormData, { ownerScope: FIELD_OWNERS.REQUESTER });

  const employeeSignatureImage = await snapshotUserSignature(requester.signatureImage);

  const status = resolveSubmitStatus(type.approvalChainPreset);
  const now = new Date();

  // Auto-assign immediately on submit, regardless of chain length — routing
  // is based on the requester's subsidiary/site, which doesn't change during
  // approval, so there's no reason to defer it. Fulfillment itself still
  // stays gated on APPROVED (see requests.assignment.js).
  const assigneeId = await resolveAssigneeId(requester);
  const assignedAt = assigneeId ? now : null;

  const created = await RequestModel.createRequest(
    {
      title:            title ?? type.name,
      description:      description ?? null,
      status,
      formData:         ownedFormData,
      templateVersion:  type.templateVersion,
      templateSnapshot: type.formTemplate,
      employeeSignatureImage,
      submittedAt:      now,
      requesterId:      requester.id,
      requestTypeId:    type.id,
      assigneeId,
      assignedAt,
    },
    approvalSteps,
  );

  // NONE-preset types skip the approval chain entirely and land here already
  // APPROVED — the only other PDF trigger (chain-completion) never fires for
  // them, so this is their sole generation point.
  if (created.status === REQUEST_STATUS.APPROVED) {
    await finalizePdfForRequest(created.id);
  }

  return created;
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
    where.NOT = { status: REQUEST_STATUS.DRAFT };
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

/**
 * Streams a request's archived PDF, generating it on the spot if it's
 * somehow still missing (the eager generation at APPROVED-transition time
 * failed, or hasn't run yet for some other reason) — this lazy path is the
 * only "retry" the PDF pipeline needs; every download attempt doubles as one.
 */
export async function getRequestPdf(id, user) {
  let request = await requireRequest(id);
  if (!canViewRequest(user, request)) {
    throw createError(403, 'Insufficient permissions');
  }
  if (!PDF_ELIGIBLE_STATUSES.includes(request.status)) {
    throw createError(404, 'No PDF available for this request yet', ERROR_CODES.PDF_NOT_AVAILABLE);
  }

  if (!request.pdfPath) {
    await finalizePdfForRequest(id);
    request = await requireRequest(id);
  }
  if (!request.pdfPath) {
    throw createError(500, 'PDF generation failed — try again shortly', ERROR_CODES.PDF_NOT_AVAILABLE);
  }

  return getObjectStream(request.pdfPath);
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

  const fieldOwners = resolveFieldOwners({ requesterId: user.id, approvalSteps: [] });
  const ownedFormData = filterFormDataByOwner(type.formTemplate, data.formData, fieldOwners, user.id);
  validateFormData(type.formTemplate, ownedFormData, { partial: true, ownerScope: FIELD_OWNERS.REQUESTER });

  const request = await RequestModel.createRequest({
    title:            data.title ?? type.name,
    description:      data.description ?? null,
    status:           REQUEST_STATUS.DRAFT,
    formData:         ownedFormData,
    templateVersion:  type.templateVersion,
    templateSnapshot: type.formTemplate,
    requesterId:      user.id,
    requestTypeId:    type.id,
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

  if (request.status !== REQUEST_STATUS.DRAFT) {
    throw createError(
      409,
      'Only draft requests can be updated',
      ERROR_CODES.INVALID_STATUS_TRANSITION,
    );
  }

  await requireActiveType(request.requestType.id);

  let ownedFormData = data.formData;
  if (data.formData) {
    const templateDoc = request.templateSnapshot ?? request.requestType.formTemplate;
    const fieldOwners = resolveFieldOwners({ requesterId: request.requester.id, approvalSteps: [] });
    ownedFormData = filterFormDataByOwner(templateDoc, data.formData, fieldOwners, user.id);
    validateFormData(templateDoc, ownedFormData, { partial: true, ownerScope: FIELD_OWNERS.REQUESTER });
  }

  const updated = await RequestModel.updateRequest(id, {
    ...(data.title !== undefined && { title: data.title }),
    ...(data.description !== undefined && { description: data.description }),
    ...(data.formData !== undefined && { formData: ownedFormData }),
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

  if (request.status !== REQUEST_STATUS.DRAFT) {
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
  const templateDoc = request.templateSnapshot ?? type.formTemplate;
  const finalFormData = applyComputedFields(templateDoc, request.formData ?? {});
  validateFormData(templateDoc, finalFormData, { ownerScope: FIELD_OWNERS.REQUESTER });

  const employeeSignatureImage = await snapshotUserSignature(requester.signatureImage);

  const approvalSteps = await buildApprovalSteps(type.approvalChainPreset, requester);
  const status = resolveSubmitStatus(type.approvalChainPreset);
  const now = new Date();

  // Auto-assign immediately on submit, regardless of chain length — see
  // persistSubmittedRequest() above for the rationale.
  const assigneeId = await resolveAssigneeId(requester);
  const assignedAt = assigneeId ? now : null;

  const updated = await RequestModel.submitDraft(id, {
    status, approvalSteps, assigneeId, assignedAt, formData: finalFormData, employeeSignatureImage,
  });

  if (updated.status === REQUEST_STATUS.APPROVED) {
    await finalizePdfForRequest(updated.id);
  }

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

export async function listPendingApprovals(user, { page, limit } = {}) {
  const [requests, total] = await Promise.all([
    RequestModel.findPendingForApprover({ approverId: user.id, page, limit }),
    RequestModel.countPendingForApprover(user.id),
  ]);

  return { requests, total, page, limit };
}

export { approveRequest, rejectRequest } from './requests.approval.js';
export { assignRequest, startRequest, completeRequest } from './requests.assignment.js';
