/**
 * Requests Authorization — view/action guards specific to the requests module.
 */

import { ROLES, userHasRole } from '../../../lib/roles.js';
import { REQUEST_STATUS } from '../../../lib/constants.js';
import { createError } from '../../../lib/api/errors.js';
import { isAdminManager, assertAdminManager } from '../../../lib/authz.js';
import { requireRequester } from './requests.helpers.js';

export { isAdminManager, assertAdminManager };

export function canViewRequest(user, request) {
  if (userHasRole(user, ROLES.IT_ADMINISTRATOR)) {
    if (isAdminManager(user)) return request.status !== REQUEST_STATUS.DRAFT;
    if (request.assignee?.id === user.id && request.status !== REQUEST_STATUS.DRAFT) return true;
  }
  if (request.requester.id === user.id) return true;
  return request.approvalSteps?.some((step) => step.approver.id === user.id) ?? false;
}

export function assertAssignedActor(user, request) {
  if (request.assignee?.id !== user.id) {
    throw createError(403, 'Only the assigned IT admin can perform this action');
  }
}

/**
 * Assignable pool is single-role IT_ADMINISTRATOR only — a dual-role holder
 * (Head of IT) routes/assigns work but never personally processes it, so
 * they're excluded as a target even though they do hold IT_ADMINISTRATOR.
 */
export async function requireItAdminAssignee(id) {
  if (!id) {
    throw createError(400, 'Assignee user id is required');
  }
  const user = await requireRequester(id);
  if (!userHasRole(user, ROLES.IT_ADMINISTRATOR) || isAdminManager(user)) {
    throw createError(400, 'Assignee must be a regular IT admin');
  }
  return user;
}
