/**
 * Requests Helpers — shared fetch/lookup primitives used across the requests
 * module's orchestration, approval, and assignment files.
 */

import { RequestModel } from '../../models/request.model.js';
import { RequestAssignmentRuleModel } from '../../models/request-assignment-rule.model.js';
import { UserModel } from '../../models/user.model.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { assertFound } from '../../lib/assertFound.js';

export async function requireRequest(id) {
  return assertFound(await RequestModel.findById(id), 'Request not found', ERROR_CODES.REQUEST_NOT_FOUND);
}

export async function requireRequester(userId) {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);
  }
  return user;
}

export async function resolveAssigneeId(requester) {
  const rule = await RequestAssignmentRuleModel.findMatch({
    subsidiary: requester.subsidiary,
    site:       requester.site,
  });
  return rule?.assignee?.id ?? null;
}
