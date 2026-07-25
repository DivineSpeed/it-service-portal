import { RequestTypeModel } from '../../models/requests/request-type.model.js';
import { RequestCategoryModel } from '../../models/requests/request-category.model.js';
import { UserModel } from '../../models/user.model.js';
import { writeAuditLog } from '../../lib/audit.js';
import { AUDIT_ACTIONS, ENTITY_TYPES } from '../../lib/constants.js';
import { createError } from '../../lib/api/errors.js';
import { ERROR_CODES } from '../../lib/api/error-codes.js';
import { assertFound } from '../../lib/api/assertFound.js';
import { isHiddenFromViewer } from '../../lib/authz.js';
import { validateTemplateDoc } from '../../lib/requests/tiptap-template.js';
import { resolveSelfMatchedOwners } from '../../lib/requests/approval-chain.js';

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

export async function getRequestTypeById(id, { viewerRole, viewerId } = {}) {
  const type = await requireType(id);
  if (isHiddenFromViewer(type, viewerRole)) {
    throw createError(404, 'Request type not found', ERROR_CODES.REQUEST_TYPE_NOT_FOUND);
  }

  // F12: tells the fill form which non-REQUESTER owned fields this specific
  // viewer would also need to fill themselves, since they self-match one of
  // the chain's approval steps (e.g. Head of IT - Dick submitting a request
  // whose INFO_RESP_DICK step auto-approves to himself).
  let selfMatchedOwners = [];
  if (viewerId) {
    const viewer = await UserModel.findById(viewerId);
    if (viewer) {
      selfMatchedOwners = await resolveSelfMatchedOwners(type.approvalChainPreset, viewer);
    }
  }

  return { ...type, selfMatchedOwners };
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

  // Reruns even when only `approvalChainPreset` changes (no new
  // `formTemplate`) — otherwise a preset-only edit could silently orphan an
  // existing field whose `owner` has no step in the new preset, since this
  // check would never fire against the template that's actually still live.
  if (data.formTemplate !== undefined || data.approvalChainPreset !== undefined) {
    validateTemplateDoc(data.formTemplate ?? existing.formTemplate, {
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
