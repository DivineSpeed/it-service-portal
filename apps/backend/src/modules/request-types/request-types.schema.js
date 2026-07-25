import { z } from 'zod';
import { APPROVAL_CHAIN_PRESETS } from '../../lib/constants.js';

/**
 * Loose top-level shape check only — a TipTap document is an arbitrarily
 * nested node tree, so deep validation (variable attrs, owner-vs-chain
 * compatibility) happens in request-types.service.js via
 * `validateTemplateDoc()` (lib/requests/tiptap-template.js), which has the resolved
 * `approvalChainPreset` in hand (payload on create, existing row on update).
 */
const formTemplateSchema = z.object({
  type:    z.literal('doc'),
  content: z.array(z.record(z.string(), z.unknown())),
});

/**
 * Custom messages are short codes (not free text) so the frontend can
 * translate them — same convention as ERROR_CODES elsewhere in this app.
 * See RequestTypeEditorPage.jsx's field-error rendering.
 */
export const createRequestTypeSchema = z.object({
  name:                z.string().min(2, 'NAME_TOO_SHORT').max(120, 'NAME_TOO_LONG').trim(),
  description:         z.string().max(2000, 'DESCRIPTION_TOO_LONG').trim().optional().nullable(),
  categoryId:          z.string().min(1).max(64),
  approvalChainPreset: z.enum(Object.values(APPROVAL_CHAIN_PRESETS)),
  formTemplate:        formTemplateSchema,
  sortOrder:           z.number().int().min(0).max(9999).optional().default(0),
  isActive:            z.boolean().optional().default(true),
});

export const updateRequestTypeSchema = z.object({
  name:                z.string().min(2, 'NAME_TOO_SHORT').max(120, 'NAME_TOO_LONG').trim().optional(),
  description:         z.string().max(2000, 'DESCRIPTION_TOO_LONG').trim().optional().nullable(),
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
