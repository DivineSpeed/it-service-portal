/**
 * Requests Approval — decides step-advancement / status transitions for
 * approve and reject, orchestrating the RequestModel's transaction primitives.
 */

import { RequestModel } from '../../../models/requests/request.model.js';
import { AUDIT_ACTIONS, ENTITY_TYPES, REQUEST_STATUS, APPROVAL_STEP_STATUS } from '../../../lib/constants.js';
import { createError } from '../../../lib/api/errors.js';
import { ERROR_CODES } from '../../../lib/api/error-codes.js';
import { writeAuditLog } from '../../../lib/audit.js';
import { filterFormDataByOwner, validateFormData } from '../../../lib/requests/tiptap-template.js';
import { resolveFieldOwners } from '../../../lib/requests/approval-chain.js';
import { requireRequest, resolveAssigneeId, finalizePdfForRequest, invalidateStatsCache } from './requests.helpers.js';
import { canViewRequest } from './requests.authz.js';
import { snapshotUserSignature } from '../../signatures/signatures.service.js';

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

async function transitionApproval(requestId, approverId, decide) {
  return RequestModel.runInTransaction(async (tx) => {
    const snapshot = await RequestModel.getApprovalSnapshot(tx, requestId);
    if (!snapshot) return { error: 'NOT_FOUND' };

    const pendingStep = snapshot.approvalSteps.find((s) => s.status === APPROVAL_STEP_STATUS.PENDING);
    if (!pendingStep) return { error: 'NO_PENDING_STEP' };
    if (pendingStep.approverId !== approverId) return { error: 'NOT_CURRENT_APPROVER' };
    if (snapshot.status !== REQUEST_STATUS.SUBMITTED) return { error: 'INVALID_STATUS' };

    await decide(tx, { snapshot, pendingStep });

    return RequestModel.findByIdTx(tx, requestId);
  });
}

function processApproval(requestId, approverId, comment, formData, signatureImage) {
  return transitionApproval(requestId, approverId, async (tx, { snapshot, pendingStep }) => {
    // Always validated, even when the approver sends no formData at all —
    // otherwise a step whose owned fields are required (e.g. VPN's IT Dick
    // equipment fields) could be approved while leaving them blank forever.
    const templateDoc = snapshot.templateSnapshot;
    const fieldOwners = resolveFieldOwners({ requesterId: snapshot.requesterId, approvalSteps: snapshot.approvalSteps });
    const ownedFormData = formData ? filterFormDataByOwner(templateDoc, formData, fieldOwners, approverId) : {};
    const mergedFormData = { ...(snapshot.formData ?? {}), ...ownedFormData };
    validateFormData(templateDoc, mergedFormData, { ownerScope: pendingStep.stepType });
    if (Object.keys(ownedFormData).length > 0) {
      await RequestModel.updateFormDataTx(tx, requestId, mergedFormData);
    }

    await RequestModel.markStepDecision(tx, pendingStep.id, APPROVAL_STEP_STATUS.APPROVED, comment ?? null, signatureImage);

    const nextWaiting = snapshot.approvalSteps.find((s) => s.status === APPROVAL_STEP_STATUS.WAITING);
    if (nextWaiting) {
      await RequestModel.markStepPending(tx, nextWaiting.id);
    } else {
      await RequestModel.markRequestStatus(tx, requestId, REQUEST_STATUS.APPROVED);
    }
  });
}

function processRejection(requestId, approverId, comment, signatureImage) {
  return transitionApproval(requestId, approverId, async (tx, { snapshot, pendingStep }) => {
    await RequestModel.markStepDecision(tx, pendingStep.id, APPROVAL_STEP_STATUS.REJECTED, comment, signatureImage);

    const waitingIds = snapshot.approvalSteps
      .filter((s) => s.status === APPROVAL_STEP_STATUS.WAITING)
      .map((s) => s.id);

    if (waitingIds.length > 0) {
      await RequestModel.skipSteps(tx, waitingIds);
    }

    await RequestModel.markRequestStatus(tx, requestId, REQUEST_STATUS.REJECTED);
  });
}

export async function approveRequest(id, { comment, formData }, user) {
  const request = await requireRequest(id);
  if (!canViewRequest(user, request)) {
    throw createError(403, 'Insufficient permissions');
  }

  const signatureImage = await snapshotUserSignature(user.signatureImage);

  let updated = mapApprovalError(
    await processApproval(id, user.id, comment ?? null, formData, signatureImage),
  );

  if (updated.status === REQUEST_STATUS.APPROVED) {
    if (!updated.assignee) {
      const assigneeId = await resolveAssigneeId(updated.requester);
      if (assigneeId) {
        updated = await RequestModel.updateRequest(id, {
          assigneeId,
          assignedAt: new Date(),
        });
      }
    }

    // Fire-and-forget: Puppeteer generation is multi-second and the caller
    // is waiting on this HTTP response (the approve modal). finalizePdfForRequest
    // already fails soft internally, and the lazy GET /requests/:id/pdf path
    // regenerates on demand if this hasn't finished by the time it's opened.
    finalizePdfForRequest(id);
  }

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_APPROVED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: 'requestApproved',
    detailsParams: { title: updated.title },
    userId:     user.id,
  });

  await invalidateStatsCache();

  return updated;
}

export async function rejectRequest(id, { comment }, user) {
  const request = await requireRequest(id);
  if (!canViewRequest(user, request)) {
    throw createError(403, 'Insufficient permissions');
  }

  // Matches approveRequest: a rejection is still a real, accountable decision
  // by this approver, so it carries their signature the same way.
  const signatureImage = await snapshotUserSignature(user.signatureImage);

  const updated = mapApprovalError(
    await processRejection(id, user.id, comment, signatureImage),
  );

  // Fire-and-forget, same as approveRequest — a rejected request is archived
  // too, and the lazy GET /requests/:id/pdf path covers any failure here.
  finalizePdfForRequest(id);

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_REJECTED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: 'requestRejected',
    detailsParams: { title: updated.title, comment },
    userId:     user.id,
  });

  await invalidateStatsCache();

  return updated;
}
