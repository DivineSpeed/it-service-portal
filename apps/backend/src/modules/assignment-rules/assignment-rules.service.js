import { RequestAssignmentRuleModel } from '../../models/requests/request-assignment-rule.model.js';
import { UserModel } from '../../models/user.model.js';
import { createError } from '../../lib/api/errors.js';
import { ERROR_CODES } from '../../lib/api/error-codes.js';
import { assertFound } from '../../lib/api/assertFound.js';
import { ROLES, userHasRole } from '../../lib/roles.js';
import { isAdminManager } from '../../lib/authz.js';

// Same "assignable pool is single-role IT_ADMINISTRATOR only" restriction as
// requireItAdminAssignee (requests.authz.js) — a routing rule auto-assigns at
// submission time, so it must be held to the same standard as a manual
// assignment: a dual-role holder (Head of IT) routes/assigns work but never
// personally processes it.
async function requireAssigneeUser(id) {
  const user = assertFound(await UserModel.findById(id), 'User not found', ERROR_CODES.USER_NOT_FOUND);
  if (!userHasRole(user, ROLES.IT_ADMINISTRATOR) || isAdminManager(user)) {
    throw createError(400, 'Assignee must be a regular IT admin');
  }
  return user;
}

export async function listRules() {
  return RequestAssignmentRuleModel.findMany();
}

export async function upsertRule(data) {
  await requireAssigneeUser(data.assigneeUserId);
  return RequestAssignmentRuleModel.upsert({
    subsidiary:     data.subsidiary,
    site:           data.site,
    assigneeUserId: data.assigneeUserId,
    isActive:       data.isActive ?? true,
  });
}

export async function updateRule(id, data) {
  if (data.assigneeUserId) await requireAssigneeUser(data.assigneeUserId);
  return RequestAssignmentRuleModel.update(id, data);
}

export async function deleteRule(id) {
  return RequestAssignmentRuleModel.delete(id);
}

