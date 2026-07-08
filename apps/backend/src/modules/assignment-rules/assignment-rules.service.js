import { RequestAssignmentRuleModel } from '../../models/request-assignment-rule.model.js';
import { UserModel } from '../../models/user.model.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { ROLES } from '../../lib/roles.js';

async function requireAssigneeUser(id) {
  const user = await UserModel.findById(id);
  if (!user) throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);
  if (user.role !== ROLES.IT_ADMINISTRATOR) {
    throw createError(400, 'Assignee must be an IT admin');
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

