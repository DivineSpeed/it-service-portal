import { RequestTypeModel } from '../../models/request-type.model.js';
import { RequestCategoryModel } from '../../models/request-category.model.js';
import { writeAuditLog } from '../../lib/audit.js';
import { AUDIT_ACTIONS, ENTITY_TYPES } from '../../lib/constants.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { assertFound } from '../../lib/assertFound.js';
import { isHiddenFromViewer } from '../../lib/authz.js';
import { validateTemplateDoc } from '../../lib/tiptap-template.js';

async function requireType(id) {
  return assertFound(
    await RequestTypeModel.findById(id),
    'Request type not found',
    ERROR_CODES.REQUEST_TYPE_NOT_FOUND,
  );
}

async function requireCategoryId(categoryId) {
  return assertFound(
    await RequestCategoryModel.findById(categoryId),
    'Request category not found',
    ERROR_CODES.REQUEST_CATEGORY_NOT_FOUND,
  );
}

export async function listRequestTypes({
  includeInactive = false,
  categoryId,
  categorySlug,
} = {}) {
  return RequestTypeModel.findMany({
    activeOnly: !includeInactive,
    categoryId,
    categorySlug,
  });
}

export async function getRequestTypeById(id, { viewerRole } = {}) {
  const type = await requireType(id);
  if (isHiddenFromViewer(type, viewerRole)) {
    throw createError(404, 'Request type not found', ERROR_CODES.REQUEST_TYPE_NOT_FOUND);
  }
  return type;
}

export async function createRequestType(data, actorId) {
  await requireCategoryId(data.categoryId);
  validateTemplateDoc(data.formTemplate, { approvalChainPreset: data.approvalChainPreset });

  const type = await RequestTypeModel.create({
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
  const existing = await requireType(id);
  if (data.categoryId) await requireCategoryId(data.categoryId);

  if (data.formTemplate !== undefined) {
    validateTemplateDoc(data.formTemplate, {
      approvalChainPreset: data.approvalChainPreset ?? existing.approvalChainPreset,
    });
  }

  const type = await RequestTypeModel.update(id, {
    ...(data.name !== undefined && { name: data.name }),
    ...(data.description !== undefined && { description: data.description }),
    ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
    ...(data.approvalChainPreset !== undefined && { approvalChainPreset: data.approvalChainPreset }),
    ...(data.formTemplate !== undefined && {
      formTemplate:    data.formTemplate,
      templateVersion: existing.templateVersion + 1,
    }),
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
  await RequestTypeModel.update(id, { isActive: false });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_TYPE_DELETED,
    entityType: ENTITY_TYPES.REQUEST_TYPE,
    entityId:   id,
    details:    `Deactivated request type "${type.name}"`,
    userId:     actorId,
  });
}
