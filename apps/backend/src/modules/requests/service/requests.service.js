/**
 * Requests Service — create, draft, submit, and list employee requests.
 *
 * Approve/reject and assignment/fulfillment actions live in
 * requests.approval.js / requests.assignment.js and are re-exported here so
 * the controller has a single import source.
 */

import { RequestModel } from '../../../models/requests/request.model.js';
import { RequestTypeModel } from '../../../models/requests/request-type.model.js';
import { writeAuditLog } from '../../../lib/audit.js';
import { validateFormData, filterFormDataByOwner, applyComputedFields } from '../../../lib/requests/tiptap-template.js';
import { assertCanSubmitRequests, buildApprovalSteps, resolveFieldOwners, resolveSelfMatchedOwners } from '../../../lib/requests/approval-chain.js';
import { snapshotUserSignature } from '../../signatures/signatures.service.js';
import { AUDIT_ACTIONS, ENTITY_TYPES, APPROVAL_CHAIN_PRESETS, APPROVAL_STEP_STATUS, REQUEST_SORT_FIELDS, REQUEST_STATUS, FIELD_OWNERS } from '../../../lib/constants.js';
import { createError } from '../../../lib/api/errors.js';
import { ERROR_CODES } from '../../../lib/api/error-codes.js';
import { ROLES, userHasRole } from '../../../lib/roles.js';
import { isAdminManager, canViewRequest } from './requests.authz.js';
import { requireRequest, requireRequester, resolveAssigneeId, finalizePdfForRequest, invalidateStatsCache } from './requests.helpers.js';
import { getObjectStream } from '../../../lib/storage/object-storage.js';

const PDF_ELIGIBLE_STATUSES = [REQUEST_STATUS.APPROVED, REQUEST_STATUS.IN_PROGRESS, REQUEST_STATUS.COMPLETED, REQUEST_STATUS.REJECTED];

async function requireActiveType(requestTypeId) {
  const type = await RequestTypeModel.findById(requestTypeId);
  if (!type || !type.isActive) {
    throw createError(404, 'Request type not found', ERROR_CODES.REQUEST_TYPE_NOT_FOUND);
  }
  return type;
}

function resolveSubmitStatus(preset, approvalSteps) {
  // Also lands on APPROVED when every step auto-approved (e.g. GD submitting
  // an EXECUTIVE_ONLY request) — same instant-approve treatment as NONE.
  if (approvalSteps.length > 0 && approvalSteps.every((s) => s.status === APPROVAL_STEP_STATUS.APPROVED)) {
    return REQUEST_STATUS.APPROVED;
  }
  return preset === APPROVAL_CHAIN_PRESETS.NONE ? REQUEST_STATUS.APPROVED : REQUEST_STATUS.SUBMITTED;
}

/** Patches the requester's own signature into any auto-approved step — same
 * person, same moment, avoids a second object-storage snapshot copy. */
function attachSelfApprovalSignatures(approvalSteps, employeeSignatureImage) {
  for (const step of approvalSteps) {
    if (step.status === APPROVAL_STEP_STATUS.APPROVED) {
      step.signatureImage = employeeSignatureImage;
    }
  }
}

/**
 * Draft-time equivalent of resolveFieldOwners() — a draft has no
 * ApprovalStep rows yet (those only get built at actual submission), so
 * self-matched owner roles (F12) have to be resolved hypothetically here
 * instead of read off real steps, or a requester's own self-matched fields
 * would be silently stripped by filterFormDataByOwner every time they save a
 * draft, well before submitRequest ever gets a chance to see them.
 */
async function resolveDraftOwnerScope(preset, requester) {
  const selfMatched = await resolveSelfMatchedOwners(preset, requester);
  const fieldOwners = {
    [FIELD_OWNERS.REQUESTER]: requester.id,
    ...Object.fromEntries(selfMatched.map((owner) => [owner, requester.id])),
  };
  return { fieldOwners, ownerScope: [FIELD_OWNERS.REQUESTER, ...selfMatched] };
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

  // Minted before buildApprovalSteps so an auto-approved step's decidedAt can
  // never sort earlier than this request's own submittedAt below.
  const now = new Date();

  const approvalSteps = await buildApprovalSteps(type.approvalChainPreset, requester, now);
  const fieldOwners = resolveFieldOwners({ requesterId: requester.id, approvalSteps });
  // Steps already resolved to the requester themselves — cheaper than a
  // second resolveSelfMatchedOwners() pass since buildApprovalSteps already
  // did this same resolution to build approvalSteps above.
  const selfMatchedOwners = approvalSteps
    .filter((step) => step.approverId === requester.id)
    .map((step) => step.stepType);
  const ownedFormData = applyComputedFields(
    type.formTemplate,
    filterFormDataByOwner(type.formTemplate, formData, fieldOwners, requester.id),
  );
  validateFormData(type.formTemplate, ownedFormData, { ownerScope: [FIELD_OWNERS.REQUESTER, ...selfMatchedOwners] });

  const employeeSignatureImage = await snapshotUserSignature(requester.signatureImage);
  attachSelfApprovalSignatures(approvalSteps, employeeSignatureImage);

  const status = resolveSubmitStatus(type.approvalChainPreset, approvalSteps);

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
    // Fire-and-forget — see the comment in requests.approval.js's approveRequest.
    finalizePdfForRequest(created.id);
  }

  return created;
}

function buildRequestOrderBy(sortBy = 'submittedAt', sortOrder = 'desc') {
  const field = REQUEST_SORT_FIELDS.includes(sortBy) ? sortBy : 'submittedAt';
  const order = sortOrder === 'asc' ? 'asc' : 'desc';
  // submittedAt is the only sortable field that can be null (DRAFT requests
  // haven't been submitted yet). Postgres's un-annotated default puts nulls
  // FIRST on a descending sort — meaning drafts would jump to the very top
  // of "My Requests" ahead of everything actually submitted. Pin nulls last
  // regardless of direction so a draft never outranks real submissions.
  if (field === 'submittedAt') return { submittedAt: { sort: order, nulls: 'last' } };
  return { [field]: order };
}

export async function listRequests(
  user,
  {
    page,
    limit,
    mine,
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

  // mine=true always means "requests I personally submitted", regardless of
  // role — this is what any role's own "My Requests" page needs, distinct
  // from the IT-admin fulfillment queue below (which is the default view for
  // that role when mine isn't set, e.g. the dispatcher's RequestsQueuePage).
  if (mine) {
    where.requesterId = user.id;
  } else if (userHasRole(user, ROLES.IT_ADMINISTRATOR)) {
    // Employee/Manager: own requests only
    // IT Admin:
    //   - AdminManager (Head of IT) sees all non-draft requests
    //   - Regular IT admin sees assigned non-draft requests only
    where.NOT = { status: REQUEST_STATUS.DRAFT };
    if (!isAdminManager(user)) {
      where.assigneeId = user.id;
    }
  } else {
    where.requesterId = user.id;
  }

  const resolvedSearch = (search ?? q)?.trim();
  if (resolvedSearch) {
    where.OR = [
      { title: { contains: resolvedSearch, mode: 'insensitive' } },
      { requestType: { name: { contains: resolvedSearch, mode: 'insensitive' } } },
      { requester: { fullName: { contains: resolvedSearch, mode: 'insensitive' } } },
    ];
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

  // Assignee filtering is meaningful only for IT admins, and only an
  // AdminManager can query unassigned / arbitrary assignees. For regular IT
  // admin it's always self. Never applies to a mine=true "my own requests" query.
  if (!mine && userHasRole(user, ROLES.IT_ADMINISTRATOR) && isAdminManager(user)) {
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

    await invalidateStatsCache();

    return request;
  }

  const { fieldOwners, ownerScope } = await resolveDraftOwnerScope(type.approvalChainPreset, requester);
  const ownedFormData = filterFormDataByOwner(type.formTemplate, data.formData, fieldOwners, user.id);
  validateFormData(type.formTemplate, ownedFormData, { partial: true, ownerScope });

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

  const type = await requireActiveType(request.requestType.id);

  let ownedFormData = data.formData;
  if (data.formData) {
    const templateDoc = request.templateSnapshot ?? request.requestType.formTemplate;
    const requester = await requireRequester(user.id);
    const { fieldOwners, ownerScope } = await resolveDraftOwnerScope(type.approvalChainPreset, requester);
    ownedFormData = filterFormDataByOwner(templateDoc, data.formData, fieldOwners, user.id);
    validateFormData(templateDoc, ownedFormData, { partial: true, ownerScope });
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
  const selfMatchedOwners = await resolveSelfMatchedOwners(type.approvalChainPreset, requester);
  validateFormData(templateDoc, finalFormData, { ownerScope: [FIELD_OWNERS.REQUESTER, ...selfMatchedOwners] });

  const employeeSignatureImage = await snapshotUserSignature(requester.signatureImage);

  // Minted before buildApprovalSteps so an auto-approved step's decidedAt can
  // never sort earlier than this request's own submittedAt below.
  const now = new Date();

  const approvalSteps = await buildApprovalSteps(type.approvalChainPreset, requester, now);
  attachSelfApprovalSignatures(approvalSteps, employeeSignatureImage);
  const status = resolveSubmitStatus(type.approvalChainPreset, approvalSteps);

  // Auto-assign immediately on submit, regardless of chain length — see
  // persistSubmittedRequest() above for the rationale.
  const assigneeId = await resolveAssigneeId(requester);
  const assignedAt = assigneeId ? now : null;

  const updated = await RequestModel.submitDraft(id, {
    status, approvalSteps, assigneeId, assignedAt, formData: finalFormData, employeeSignatureImage, submittedAt: now,
  });

  if (updated.status === REQUEST_STATUS.APPROVED) {
    // Fire-and-forget — see the comment in requests.approval.js's approveRequest.
    finalizePdfForRequest(updated.id);
  }

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_SUBMITTED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: 'requestSubmitted',
    detailsParams: { title: updated.title, typeName: type.name },
    userId:     user.id,
  });

  await invalidateStatsCache();

  return updated;
}

export async function listPendingApprovals(user, { page, limit, search, q } = {}) {
  const resolvedSearch = (search ?? q)?.trim();
  const [requests, total] = await Promise.all([
    RequestModel.findPendingForApprover({ approverId: user.id, page, limit, search: resolvedSearch }),
    RequestModel.countPendingForApprover({ approverId: user.id, search: resolvedSearch }),
  ]);

  return { requests, total, page, limit };
}

export async function listApprovalHistory(user, { page, limit, search, q, status, statuses, sortBy, sortOrder } = {}) {
  const resolvedSearch = (search ?? q)?.trim();
  const [requests, total] = await Promise.all([
    RequestModel.findDecidedForApprover({
      approverId: user.id, page, limit, search: resolvedSearch, status, statuses, sortBy, sortOrder,
    }),
    RequestModel.countDecidedForApprover({ approverId: user.id, search: resolvedSearch, status, statuses }),
  ]);

  return { requests, total, page, limit };
}

export { approveRequest, rejectRequest } from './requests.approval.js';
export { assignRequest, startRequest, completeRequest } from './requests.assignment.js';
