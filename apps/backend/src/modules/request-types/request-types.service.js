import { RequestModel } from '../../models/request.model.js';
import { RequestCategoryModel } from '../../models/request-category.model.js';
import { writeAuditLog } from '../../lib/audit.js';
import { AUDIT_ACTIONS, ENTITY_TYPES } from '../../lib/constants.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { ROLES } from '../../lib/roles.js';

async function requireType(id) {
  const type = await RequestModel.findTypeById(id);
  if (!type) {
    throw createError(404, 'Request type not found', ERROR_CODES.REQUEST_TYPE_NOT_FOUND);
  }
  return type;
}

async function requireCategoryId(categoryId) {
  const category = await RequestCategoryModel.findById(categoryId);
  if (!category) {
    throw createError(404, 'Request category not found', ERROR_CODES.REQUEST_CATEGORY_NOT_FOUND);
  }
  return category;
}

export async function listRequestTypes({
  includeInactive = false,
  categoryId,
  categorySlug,
} = {}) {
  return RequestModel.findManyTypes({
    activeOnly: !includeInactive,
    categoryId,
    categorySlug,
  });
}

export async function getRequestTypeById(id, { viewerRole } = {}) {
  const type = await requireType(id);
  if (!type.isActive && viewerRole !== ROLES.IT_ADMINISTRATOR) {
    throw createError(404, 'Request type not found', ERROR_CODES.REQUEST_TYPE_NOT_FOUND);
  }
  return type;
}

export async function createRequestType(data, actorId) {
  await requireCategoryId(data.categoryId);

  const type = await RequestModel.createType({
    name:                data.name,
    description:         data.description ?? null,
    categoryId:          data.categoryId,
    approvalChainPreset: data.approvalChainPreset,
    formTemplate:        data.formTemplate,
    sortOrder:           data.sortOrder ?? 0,
    isActive:            data.isActive ?? true,
  });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_TYPE_CREATED,
    entityType: ENTITY_TYPES.REQUEST_TYPE,
    entityId:   type.id,
    details:    `Created request type "${type.name}" (${type.approvalChainPreset})`,
    userId:     actorId,
  });

  return type;
}

export async function updateRequestType(id, data, actorId) {
  await requireType(id);
  if (data.categoryId) await requireCategoryId(data.categoryId);

  const type = await RequestModel.updateType(id, {
    ...(data.name !== undefined && { name: data.name }),
    ...(data.description !== undefined && { description: data.description }),
    ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
    ...(data.approvalChainPreset !== undefined && { approvalChainPreset: data.approvalChainPreset }),
    ...(data.formTemplate !== undefined && { formTemplate: data.formTemplate }),
    ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
    ...(data.isActive !== undefined && { isActive: data.isActive }),
  });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_TYPE_UPDATED,
    entityType: ENTITY_TYPES.REQUEST_TYPE,
    entityId:   type.id,
    details:    `Updated request type "${type.name}"`,
    userId:     actorId,
  });

  return type;
}

export async function deleteRequestType(id, actorId) {
  const type = await requireType(id);
  const requestCount = await RequestModel.countRequestsForType(id);

  if (requestCount > 0) {
    throw createError(
      409,
      'Cannot delete a request type that has existing requests',
      ERROR_CODES.REQUEST_TYPE_HAS_REQUESTS,
    );
  }

  await RequestModel.deleteType(id);

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_TYPE_DELETED,
    entityType: ENTITY_TYPES.REQUEST_TYPE,
    entityId:   id,
    details:    `Deleted request type "${type.name}"`,
    userId:     actorId,
  });
}
