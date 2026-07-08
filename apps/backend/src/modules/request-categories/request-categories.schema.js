import { z } from 'zod';

const slugSchema = z.string()
  .min(2).max(60)
  .regex(/^[a-z][a-z0-9-]*$/, 'Slug must be lowercase alphanumeric with hyphens');

export const createRequestCategorySchema = z.object({
  name:        z.string().min(2).max(80).trim(),
  slug:        slugSchema,
  description: z.string().max(2000).trim().optional().nullable(),
  sortOrder:   z.number().int().min(0).max(9999).optional().default(0),
  isActive:    z.boolean().optional().default(true),
});

export const updateRequestCategorySchema = z.object({
  name:        z.string().min(2).max(80).trim().optional(),
  slug:        slugSchema.optional(),
  description: z.string().max(2000).trim().optional().nullable(),
  sortOrder:   z.number().int().min(0).max(9999).optional(),
  isActive:    z.boolean().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided' },
);

export const listRequestCategoriesQuerySchema = z.object({
  includeInactive: z.enum(['true', 'false']).optional(),
  includeTypes:    z.enum(['true', 'false']).optional(),
});
