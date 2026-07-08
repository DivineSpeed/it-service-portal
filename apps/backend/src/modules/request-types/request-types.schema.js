import { z } from 'zod';
import { APPROVAL_CHAIN_PRESETS } from '../../lib/constants.js';

const formFieldSchema = z.object({
  name:        z.string().min(1).max(80),
  label:       z.string().min(1).max(200),
  type:        z.enum(['text', 'textarea', 'select', 'date', 'number', 'checkbox']),
  required:    z.boolean().optional().default(false),
  placeholder: z.string().max(200).optional(),
  options:     z.array(z.object({
    value: z.string().min(1).max(100),
    label: z.string().min(1).max(200),
  })).optional(),
  prefill:     z.enum(['fullName', 'department', 'service', 'jobTitle', 'email']).optional(),
  rows:        z.number().int().min(2).max(20).optional(),
}).superRefine((field, ctx) => {
  if (field.type === 'select' && (!field.options || field.options.length === 0)) {
    ctx.addIssue({
      code:    z.ZodIssueCode.custom,
      message: 'Select fields require at least one option',
      path:    ['options'],
    });
  }
});

const formTemplateSchema = z.object({
  fields: z.array(formFieldSchema).min(1).max(50),
});

export const createRequestTypeSchema = z.object({
  name:                z.string().min(2).max(120).trim(),
  description:         z.string().max(2000).trim().optional().nullable(),
  categoryId:          z.string().min(1).max(64),
  approvalChainPreset: z.enum(Object.values(APPROVAL_CHAIN_PRESETS)),
  formTemplate:        formTemplateSchema,
  sortOrder:           z.number().int().min(0).max(9999).optional().default(0),
  isActive:            z.boolean().optional().default(true),
});

export const updateRequestTypeSchema = z.object({
  name:                z.string().min(2).max(120).trim().optional(),
  description:         z.string().max(2000).trim().optional().nullable(),
  categoryId:          z.string().min(1).max(64).optional(),
  approvalChainPreset: z.enum(Object.values(APPROVAL_CHAIN_PRESETS)).optional(),
  formTemplate:        formTemplateSchema.optional(),
  sortOrder:           z.number().int().min(0).max(9999).optional(),
  isActive:            z.boolean().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided' },
);

export const listRequestTypesQuerySchema = z.object({
  includeInactive: z.enum(['true', 'false']).optional(),
  categoryId:      z.string().min(1).max(64).optional(),
  categorySlug:    z.string().min(2).max(60).optional(),
});
