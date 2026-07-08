import { RequestCategoryModel } from '../../models/request-category.model.js';
import { writeAuditLog } from '../../lib/audit.js';
import { AUDIT_ACTIONS, ENTITY_TYPES } from '../../lib/constants.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { ROLES } from '../../lib/roles.js';

async function requireCategory(id) {
  const category = await RequestCategoryModel.findById(id);
  if (!category) {
    throw createError(404, 'Request category not found', ERROR_CODES.REQUEST_CATEGORY_NOT_FOUND);
  }
  return category;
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
  const activeOnly = viewerRole !== ROLES.IT_ADMINISTRATOR;

  if (includeTypes) {
    const category = await RequestCategoryModel.findByIdWithTypes(id, { activeOnly });
    if (!category || (!category.isActive && activeOnly)) {
      throw createError(404, 'Request category not found', ERROR_CODES.REQUEST_CATEGORY_NOT_FOUND);
    }
    return category;
  }

  const category = await requireCategory(id);
  if (!category.isActive && viewerRole !== ROLES.IT_ADMINISTRATOR) {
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

  if (data.slug) {
    const existing = await RequestCategoryModel.findBySlug(data.slug);
    if (existing && existing.id !== id) {
      throw createError(409, 'Category slug already exists', ERROR_CODES.REQUEST_CATEGORY_SLUG_TAKEN);
    }
  }

  const category = await RequestCategoryModel.update(id, {
    ...(data.name !== undefined && { name: data.name }),
    ...(data.slug !== undefined && { slug: data.slug }),
    ...(data.description !== undefined && { description: data.description }),
    ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
    ...(data.isActive !== undefined && { isActive: data.isActive }),
  });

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
  const typeCount = await RequestCategoryModel.countTypes(id);

  if (typeCount > 0) {
    throw createError(
      409,
      'Cannot delete a category that has request types',
      ERROR_CODES.REQUEST_CATEGORY_HAS_TYPES,
    );
  }

  await RequestCategoryModel.delete(id);

  await writeAuditLog({
    action:     AUDIT_ACTIONS.REQUEST_CATEGORY_DELETED,
    entityType: ENTITY_TYPES.REQUEST_CATEGORY,
    entityId:   id,
    details:    `Deleted request category "${category.name}"`,
    userId:     actorId,
  });
}
