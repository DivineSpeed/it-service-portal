/**
 * Request Category Model — Prisma select shapes and query helpers.
 */

import prisma from '../lib/prisma.js';

export const requestCategoryBriefSelect = {
  id:       true,
  name:     true,
  slug:     true,
  isActive: true,
};

export const requestCategoryListSelect = {
  id:          true,
  name:        true,
  slug:        true,
  description: true,
  sortOrder:   true,
  isActive:    true,
  createdAt:   true,
  updatedAt:   true,
};

export const requestCategoryDetailSelect = {
  ...requestCategoryListSelect,
  _count: { select: { requestTypes: true } },
};

const nestedTypeSelect = {
  id:                  true,
  name:                true,
  description:         true,
  approvalChainPreset: true,
  sortOrder:           true,
  isActive:            true,
};

const typeOrder = [{ sortOrder: 'asc' }, { name: 'asc' }];

export const RequestCategoryModel = {
  findById: (id) =>
    prisma.requestCategory.findUnique({
      where:  { id },
      select: requestCategoryDetailSelect,
    }),

  findByIdWithTypes: (id, { activeOnly = true } = {}) =>
    prisma.requestCategory.findUnique({
      where:  { id },
      select: {
        ...requestCategoryListSelect,
        requestTypes: {
          where:   activeOnly ? { isActive: true } : undefined,
          select:  nestedTypeSelect,
          orderBy: typeOrder,
        },
      },
    }),

  findBySlug: (slug) =>
    prisma.requestCategory.findUnique({
      where:  { slug },
      select: requestCategoryDetailSelect,
    }),

  findMany: ({ activeOnly = true, includeTypes = false } = {}) =>
    prisma.requestCategory.findMany({
      where:  activeOnly ? { isActive: true } : undefined,
      select: {
        ...requestCategoryListSelect,
        _count: { select: { requestTypes: true } },
        ...(includeTypes && {
          requestTypes: {
            where:   activeOnly ? { isActive: true } : undefined,
            select:  nestedTypeSelect,
            orderBy: typeOrder,
          },
        }),
      },
      orderBy: { sortOrder: 'asc' },
    }),

  countTypes: (categoryId) =>
    prisma.requestType.count({ where: { categoryId } }),

  create: (data) =>
    prisma.requestCategory.create({
      data,
      select: requestCategoryDetailSelect,
    }),

  update: (id, data) =>
    prisma.requestCategory.update({
      where:  { id },
      data,
      select: requestCategoryDetailSelect,
    }),

  deactivate: (id) =>
    prisma.requestCategory.update({
      where:  { id },
      data:   { isActive: false },
      select: requestCategoryDetailSelect,
    }),

  deactivateTypes: (categoryId) =>
    prisma.requestType.updateMany({
      where: { categoryId },
      data:  { isActive: false },
    }),
};
