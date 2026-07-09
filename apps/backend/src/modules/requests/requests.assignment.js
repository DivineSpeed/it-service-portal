/**
 * Requests Assignment — dispatcher assignment and IT-admin fulfillment actions.
 */

import { RequestModel } from '../../models/request.model.js';
import { AUDIT_ACTIONS, ENTITY_TYPES, REQUEST_STATUS } from '../../lib/constants.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { writeAuditLog } from '../../lib/audit.js';
import { requireRequest } from './requests.helpers.js';
import { assertDispatcher, assertAssignedActor, requireItAdminAssignee } from './requests.authz.js';

export async function assignRequest(id, { assigneeUserId }, user) {
  assertDispatcher(user);
  const request = await requireRequest(id);

  if (request.status === REQUEST_STATUS.DRAFT || request.status === REQUEST_STATUS.COMPLETED) {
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

  if (request.status !== REQUEST_STATUS.APPROVED) {
    throw createError(
      409,
      'This action is not allowed for the current request status',
      ERROR_CODES.INVALID_STATUS_TRANSITION,
    );
  }

  assertAssignedActor(user, request);

  const updated = await RequestModel.updateRequest(id, {
    status:    REQUEST_STATUS.IN_PROGRESS,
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

  if (request.status !== REQUEST_STATUS.IN_PROGRESS) {
    throw createError(
      409,
      'This action is not allowed for the current request status',
      ERROR_CODES.INVALID_STATUS_TRANSITION,
    );
  }

  assertAssignedActor(user, request);

  const updated = await RequestModel.updateRequest(id, {
    status:      REQUEST_STATUS.COMPLETED,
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
