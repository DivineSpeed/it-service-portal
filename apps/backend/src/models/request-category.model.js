/**
 * Request Category Model — Prisma select shapes and query helpers.
 */

import prisma from '../lib/prisma.js';

export const requestCategoryBriefSelect = {
  id:   true,
  name: true,
  slug: true,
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
        ...(includeTypes && {
          requestTypes: {
            where:   activeOnly ? { isActive: true } : undefined,
            select:  nestedTypeSelect,
            orderBy: typeOrder,
          },
        }),
        ...(!includeTypes && {
          _count: { select: { requestTypes: true } },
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

  delete: (id) =>
    prisma.requestCategory.delete({
      where:  { id },
      select: requestCategoryDetailSelect,
    }),
};
