import { z } from 'zod';

/**
 * Loose top-level shape check only — same as request-types.schema.js's
 * formTemplateSchema. Deep validation (variable attrs, REQUESTER-only
 * ownership) happens in root-template.service.js via `validateTemplateDoc()`.
 */
export const updateRootTemplateSchema = z.object({
  content: z.object({
    type:    z.literal('doc'),
    content: z.array(z.record(z.string(), z.unknown())),
  }),
});
