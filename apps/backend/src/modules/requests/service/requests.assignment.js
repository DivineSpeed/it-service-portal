/**
 * Requests Assignment — dispatcher assignment and IT-admin fulfillment actions.
 */

import { RequestModel } from '../../../models/requests/request.model.js';
import { AUDIT_ACTIONS, ENTITY_TYPES, REQUEST_STATUS, REQUEST_PROGRESS_EVENT_TYPE, REQUEST_PROGRESS_EVENT_OUTCOME } from '../../../lib/constants.js';
import { createError } from '../../../lib/api/errors.js';
import { ERROR_CODES } from '../../../lib/api/error-codes.js';
import { writeAuditLog } from '../../../lib/audit.js';
import { requireRequest, invalidateStatsCache } from './requests.helpers.js';
import { assertAdminManager, assertAssignedActor, requireItAdminAssignee } from './requests.authz.js';

export async function assignRequest(id, { assigneeUserId }, user) {
  assertAdminManager(user);
  const request = await requireRequest(id);

  if (
    request.status === REQUEST_STATUS.DRAFT
    || request.status === REQUEST_STATUS.COMPLETED
    || request.status === REQUEST_STATUS.REJECTED
  ) {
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

  // A genuine reassignment (or unassignment) while work is already underway
  // — the old assignee's progress is no longer valid for whoever ends up
  // with it next, so the request goes back to APPROVED and startedAt clears.
  // The STARTED event that got it to IN_PROGRESS in the first place is never
  // touched — this RESET event is additional history, not a correction.
  const isReassignMidProgress = request.status === REQUEST_STATUS.IN_PROGRESS
    && assigneeUserId !== (request.assignee?.id ?? null);

  // Recorded before updateRequest's own fetch-and-return, so the response
  // (and anything reading requestDetailSelect right after) already reflects
  // this new history entry, not a stale pre-insert snapshot.
  await RequestModel.addAssignmentEvent(id, {
    assigneeId:   assigneeUserId ?? null,
    assignedById: user.id,
  });

  if (isReassignMidProgress) {
    await RequestModel.addProgressEvent(id, {
      type:    REQUEST_PROGRESS_EVENT_TYPE.RESET,
      actorId: user.id,
    });
  }

  const updated = await RequestModel.updateRequest(id, {
    assigneeId: assigneeUserId,
    assignedAt: assigneeUserId ? now : null,
    ...(isReassignMidProgress && {
      status:    REQUEST_STATUS.APPROVED,
      startedAt: null,
    }),
  });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_ASSIGNED,
    entityType: ENTITY_TYPES.REQUEST,
    entityId:   updated.id,
    detailsKey: assigneeUserId ? 'requestAssigned' : 'requestUnassigned',
    detailsParams: {
      title:        updated.title,
      assigneeName: assignee?.fullName ?? null,
    },
    userId:     user.id,
  });

  await invalidateStatsCache();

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

  await RequestModel.addProgressEvent(id, {
    type:    REQUEST_PROGRESS_EVENT_TYPE.STARTED,
    actorId: user.id,
  });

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

  await invalidateStatsCache();

  return updated;
}

export async function completeRequest(id, user, { outcome = REQUEST_PROGRESS_EVENT_OUTCOME.SUCCESS, comment } = {}) {
  const request = await requireRequest(id);

  if (request.status !== REQUEST_STATUS.IN_PROGRESS) {
    throw createError(
      409,
      'This action is not allowed for the current request status',
      ERROR_CODES.INVALID_STATUS_TRANSITION,
    );
  }

  assertAssignedActor(user, request);

  await RequestModel.addProgressEvent(id, {
    type:    REQUEST_PROGRESS_EVENT_TYPE.COMPLETED,
    actorId: user.id,
    outcome,
    comment,
  });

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

  await invalidateStatsCache();

  return updated;
}
