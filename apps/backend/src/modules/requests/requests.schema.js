import { z } from 'zod';
import { paginationSchema } from '../../lib/pagination.js';
import { dateRangeRefinement } from '../../lib/dateRange.js';
import { REQUEST_STATUSES } from '../../lib/constants.js';
import { REQUEST_SORT_FIELDS, APPROVAL_HISTORY_SORT_FIELDS, SORT_ORDERS } from '../../lib/constants.js';

export const createRequestSchema = z.object({
  requestTypeId: z.string().min(1).max(64),
  title:         z.string().min(2).max(200).trim().optional(),
  description:   z.string().max(2000).trim().optional().nullable(),
  formData:      z.record(z.string(), z.unknown()).default({}),
  submit:        z.boolean().optional().default(false),
});

export const updateRequestSchema = z.object({
  title:       z.string().min(2).max(200).trim().optional(),
  description: z.string().max(2000).trim().optional().nullable(),
  formData:    z.record(z.string(), z.unknown()).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided' },
);

export const listRequestsQuerySchema = paginationSchema.extend({
  mine: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      if (typeof v === 'boolean') return v;
      return v === 'true';
    }),
  status: z.enum([...REQUEST_STATUSES]).optional(),
  statuses: z.array(z.enum([...REQUEST_STATUSES])).min(1).max(10).optional(),
  search: z.string().trim().min(1).max(200).optional(),
  q: z.string().trim().min(1).max(200).optional(),
  requestTypeId: z.string().min(1).max(64).optional(),
  categorySlug: z.string().trim().min(1).max(64).optional(),
  assigneeId: z.string().uuid().optional(),
  unassigned: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      if (typeof v === 'boolean') return v;
      return v === 'true';
    }),
  subsidiary: z.string().trim().min(1).max(80).optional(),
  site: z.string().trim().min(1).max(80).optional(),
  sortBy: z.enum(REQUEST_SORT_FIELDS).optional().default('submittedAt'),
  sortOrder: z.enum(SORT_ORDERS).optional().default('desc'),
  submittedFrom: z.coerce.date().optional(),
  submittedTo: z.coerce.date().optional(),
}).refine(...dateRangeRefinement({ fromKey: 'submittedFrom', toKey: 'submittedTo' }));

export const requestIdParamsSchema = z.object({
  id: z.string().min(1).max(64),
});

export const approveRequestSchema = z.object({
  comment:  z.string().max(2000).trim().optional().nullable(),
  formData: z.record(z.string(), z.unknown()).optional(),
  // No client-supplied signatureImage — the backend snapshots the approver's
  // own saved default signature server-side (see signatures.service.js's
  // snapshotUserSignature), so a client can never point at someone else's.
});

export const rejectRequestSchema = z.object({
  comment: z.string().min(1, 'A reason is required when rejecting').max(2000).trim(),
});

const searchableApprovalQuerySchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(200).optional(),
  q: z.string().trim().min(1).max(200).optional(),
  status: z.enum([...REQUEST_STATUSES]).optional(),
  statuses: z.array(z.enum([...REQUEST_STATUSES])).min(1).max(10).optional(),
});

export const listPendingApprovalQuerySchema = searchableApprovalQuerySchema;

export const listApprovalHistoryQuerySchema = searchableApprovalQuerySchema.extend({
  sortBy: z.enum(APPROVAL_HISTORY_SORT_FIELDS).optional().default('decidedAt'),
  sortOrder: z.enum(SORT_ORDERS).optional().default('desc'),
});

export const assignRequestSchema = z.object({
  assigneeUserId: z.string().uuid().nullable(),
});

export const completeRequestSchema = z.object({
  // Optional, defaults to SUCCESS — a bodyless call (e.g. the bulk-complete
  // action, which doesn't collect a per-item outcome) still validates.
  outcome: z.enum(['SUCCESS', 'FAILED']).optional().default('SUCCESS'),
  comment: z.string().max(2000).trim().optional(),
}).refine(
  (data) => data.outcome !== 'FAILED' || Boolean(data.comment),
  { message: 'A comment is required when marking a request as failed', path: ['comment'] },
);
