import { z } from 'zod';

export const createRuleSchema = z.object({
  subsidiary:     z.string().min(1).max(80).trim(),
  site:           z.string().min(1).max(80).trim(),
  assigneeUserId: z.string().uuid(),
  isActive:       z.boolean().optional().default(true),
});

export const updateRuleSchema = z.object({
  assigneeUserId: z.string().uuid().optional(),
  isActive:       z.boolean().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided' },
);

