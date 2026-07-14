/**
 * Requests Helpers — shared fetch/lookup primitives used across the requests
 * module's orchestration, approval, and assignment files.
 */

import { RequestModel } from '../../models/request.model.js';
import { RequestAssignmentRuleModel } from '../../models/request-assignment-rule.model.js';
import { UserModel } from '../../models/user.model.js';
import { createError } from '../../lib/errors.js';
import { ERROR_CODES } from '../../lib/error-codes.js';
import { assertFound } from '../../lib/assertFound.js';
import { renderRequestPdf } from '../../lib/pdf-render.js';
import { putObject } from '../../lib/object-storage.js';

export async function requireRequest(id) {
  return assertFound(await RequestModel.findById(id), 'Request not found', ERROR_CODES.REQUEST_NOT_FOUND);
}

export async function requireRequester(userId) {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw createError(404, 'User not found', ERROR_CODES.USER_NOT_FOUND);
  }
  return user;
}

export async function resolveAssigneeId(requester) {
  const rule = await RequestAssignmentRuleModel.findMatch({
    subsidiary: requester.subsidiary,
    site:       requester.site,
  });
  return rule?.assignee?.id ?? null;
}

/**
 * Generates and archives a request's final PDF — called once at its
 * transition to APPROVED (both call sites: chain-completion in
 * requests.approval.js, and the NONE-preset instant-approve path in
 * requests.service.js), and again lazily by `GET /requests/:id/pdf`
 * (requests.controller.js) if `pdfPath` is somehow still missing by the
 * time someone tries to download it — that lazy path is the only "retry"
 * this needs, no job queue/scheduler required for a single idempotent
 * per-request operation.
 *
 * Deliberately fails soft: the approval itself is already committed to the
 * DB by the time this runs (Puppeteer can't run inside a Prisma tx), so a
 * rendering/storage failure here can't be rolled back anyway — it's logged
 * and swallowed rather than surfaced to the approver/requester, leaving
 * `pdfPath` null for the lazy path to pick up later.
 */
export async function finalizePdfForRequest(requestId) {
  try {
    const request = await RequestModel.findById(requestId);
    // pdf-render.js falls back to the type's live formTemplate when
    // templateSnapshot is missing (only true for pre-6B/seed-fabricated rows
    // today) — so the only real "nothing to render" case is no request at all.
    if (!request) return;

    const buffer = await renderRequestPdf(request);
    const key = `requests/${requestId}/final.pdf`;
    await putObject(key, buffer, 'application/pdf');

    await RequestModel.updateRequest(requestId, {
      pdfPath:        key,
      pdfGeneratedAt: new Date(),
    });
  } catch (err) {
    console.error(`[pdf] failed to generate PDF for request ${requestId}:`, err);
  }
}
