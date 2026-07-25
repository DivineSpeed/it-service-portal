import { RequestCategoryModel } from '../../models/requests/request-category.model.js';
import { writeAuditLog } from '../../lib/audit.js';
import { AUDIT_ACTIONS, ENTITY_TYPES } from '../../lib/constants.js';
import { createError } from '../../lib/api/errors.js';
import { ERROR_CODES } from '../../lib/api/error-codes.js';
import { assertFound } from '../../lib/api/assertFound.js';
import { canSeeInactive, isHiddenFromViewer } from '../../lib/authz.js';

async function requireCategory(id) {
  return assertFound(
    await RequestCategoryModel.findById(id),
    'Request category not found',
    ERROR_CODES.REQUEST_CATEGORY_NOT_FOUND,
  );
}

export async function listRequestCategories({
  includeInactive = false,
  includeTypes = false,
} = {}) {
  return RequestCategoryModel.findMany({
    activeOnly:    !includeInactive,
    includeTypes,
  });
}

export async function getRequestCategoryById(id, { viewerRole, includeTypes = false } = {}) {
  const activeOnly = !canSeeInactive(viewerRole);

  if (includeTypes) {
    const category = await RequestCategoryModel.findByIdWithTypes(id, { activeOnly });
    if (!category || isHiddenFromViewer(category, viewerRole)) {
      throw createError(404, 'Request category not found', ERROR_CODES.REQUEST_CATEGORY_NOT_FOUND);
    }
    return category;
  }

  const category = await requireCategory(id);
  if (isHiddenFromViewer(category, viewerRole)) {
    throw createError(404, 'Request category not found', ERROR_CODES.REQUEST_CATEGORY_NOT_FOUND);
  }
  return category;
}

export async function createRequestCategory(data, actorId) {
  const existing = await RequestCategoryModel.findBySlug(data.slug);
  if (existing) {
    throw createError(409, 'Category slug already exists', ERROR_CODES.REQUEST_CATEGORY_SLUG_TAKEN);
  }

  const category = await RequestCategoryModel.create({
    name:        data.name,
    slug:        data.slug,
    description: data.description ?? null,
    sortOrder:   data.sortOrder ?? 0,
    isActive:    data.isActive ?? true,
  });

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_CATEGORY_CREATED,
    entityType: ENTITY_TYPES.REQUEST_CATEGORY,
    entityId:   category.id,
    details:    `Created request category "${category.name}" (${category.slug})`,
    userId:     actorId,
  });

  return category;
}

export async function updateRequestCategory(id, data, actorId) {
  await requireCategory(id);

  const category = await RequestCategoryModel.update(id, {
    ...(data.name !== undefined && { name: data.name }),
    ...(data.description !== undefined && { description: data.description }),
    ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
    ...(data.isActive !== undefined && { isActive: data.isActive }),
  });

  // If a category is deactivated, cascade deactivation to its request types.
  if (data.isActive === false) {
    await RequestCategoryModel.deactivateTypes(id);
  }

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_CATEGORY_UPDATED,
    entityType: ENTITY_TYPES.REQUEST_CATEGORY,
    entityId:   category.id,
    details:    `Updated request category "${category.name}"`,
    userId:     actorId,
  });

  return category;
}

export async function deleteRequestCategory(id, actorId) {
  const category = await requireCategory(id);
  await RequestCategoryModel.deactivate(id);
  await RequestCategoryModel.deactivateTypes(id);

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_CATEGORY_DELETED,
    entityType: ENTITY_TYPES.REQUEST_CATEGORY,
    entityId:   id,
    details:    `Deactivated request category "${category.name}"`,
    userId:     actorId,
  });
}
