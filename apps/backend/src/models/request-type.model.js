/**
 * Request Type Model — Prisma select shapes and query helpers for request types.
 */

import prisma from '../lib/prisma.js';
import { requestCategoryBriefSelect } from './request-category.model.js';

export const requestTypeListSelect = {
  id:                  true,
  name:                true,
  description:         true,
  approvalChainPreset: true,
  sortOrder:           true,
  isActive:            true,
  createdAt:           true,
  updatedAt:           true,
  category:            { select: requestCategoryBriefSelect },
};

export const requestTypeDetailSelect = {
  ...requestTypeListSelect,
  categoryId:      true,
  formTemplate:    true,
  templateVersion: true,
};

const typeOrder = [
  { category: { sortOrder: 'asc' } },
  { sortOrder: 'asc' },
  { name: 'asc' },
];

function buildTypeWhere({ activeOnly = true, categoryId, categorySlug } = {}) {
  const where = {};
  if (activeOnly) where.isActive = true;
  if (categoryId) where.categoryId = categoryId;
  if (categorySlug) where.category = { slug: categorySlug };
  return where;
}

export const RequestTypeModel = {
  findById: (id) =>
    prisma.requestType.findUnique({
      where:  { id },
      select: requestTypeDetailSelect,
    }),

  findMany: ({ activeOnly = true, categoryId, categorySlug } = {}) =>
    prisma.requestType.findMany({
      where:  buildTypeWhere({ activeOnly, categoryId, categorySlug }),
      select: requestTypeListSelect,
      orderBy: typeOrder,
    }),

  count: ({ activeOnly = true, categoryId, categorySlug } = {}) =>
    prisma.requestType.count({
      where: buildTypeWhere({ activeOnly, categoryId, categorySlug }),
    }),

  create: (data) =>
    prisma.requestType.create({
      data,
      select: requestTypeDetailSelect,
    }),

  update: (id, data) =>
    prisma.requestType.update({
      where:  { id },
      data,
      select: requestTypeDetailSelect,
    }),

  delete: (id) =>
    prisma.requestType.delete({
      where:  { id },
      select: requestTypeDetailSelect,
    }),
};
