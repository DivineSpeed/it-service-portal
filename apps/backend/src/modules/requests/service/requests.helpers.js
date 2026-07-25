/**
 * Requests Helpers — shared fetch/lookup primitives used across the requests
 * module's orchestration, approval, and assignment files.
 */

import { RequestModel } from '../../../models/requests/request.model.js';
import { RequestAssignmentRuleModel } from '../../../models/requests/request-assignment-rule.model.js';
import { UserModel } from '../../../models/user.model.js';
import { createError } from '../../../lib/api/errors.js';
import { ERROR_CODES } from '../../../lib/api/error-codes.js';
import { assertFound } from '../../../lib/api/assertFound.js';
import { renderRequestPdf } from '../../../lib/requests/pdf-render.js';
import { putObject } from '../../../lib/storage/object-storage.js';
import { cacheDel } from '../../../lib/storage/cache.js';
import { CACHE_KEYS } from '../../../lib/constants.js';

export async function requireRequest(id) {
  return assertFound(await RequestModel.findById(id), 'Request not found', ERROR_CODES.REQUEST_NOT_FOUND);
}

/**
 * Any request submit/assign/start/complete/approve/reject changes the admin
 * dashboard's request stats (total/byStatus/byType/trend/aging/unassigned) —
 * called from every one of those mutation points so the dispatcher's cached
 * snapshot (stats.service.js, 60s TTL) doesn't serve a stale value. A no-op
 * today with Redis disabled in dev, but cheap, correct, and future-proofs
 * against Redis being turned on later or in production.
 */
export function invalidateStatsCache() {
  return cacheDel(CACHE_KEYS.ADMIN_STATS);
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

const PDF_MAX_ATTEMPTS = 3;
const PDF_RETRY_DELAY_MS = 1500;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Generates and archives a request's final PDF — called once at its
 * transition to APPROVED (both call sites: chain-completion in
 * requests.approval.js, and the NONE-preset instant-approve path in
 * requests.service.js), and again lazily by `GET /requests/:id/pdf`
 * (requests.controller.js) if `pdfPath` is somehow still missing by the
 * time someone tries to download it.
 *
 * Retries the render+upload+persist step up to PDF_MAX_ATTEMPTS times (a
 * short delay apart) to absorb transient failures (a MinIO/network blip)
 * automatically. If every attempt fails, `pdfPath` stays null — the lazy
 * GET path (and this same retry loop) runs again next time anyone tries to
 * download it, which is the only further "retry" this needs; no job queue
 * or attempt-limiting is warranted for a low-volume, authenticated-only,
 * idempotent per-request operation.
 *
 * Deliberately fails soft: the approval itself is already committed to the
 * DB by the time this runs (Puppeteer can't run inside a Prisma tx), so a
 * rendering/storage failure here can't be rolled back anyway — every step
 * is caught and logged rather than surfaced to the approver/requester.
 */
export async function finalizePdfForRequest(requestId) {
  let request;
  try {
    request = await RequestModel.findById(requestId);
  } catch (err) {
    console.error(`[pdf] failed to load request ${requestId} for PDF generation:`, err);
    return;
  }
  // pdf-render.js falls back to the type's live formTemplate when
  // templateSnapshot is missing (only true for pre-6B/seed-fabricated rows
  // today) — so the only real "nothing to render" case is no request at all.
  if (!request) return;

  const key = `requests/${requestId}/final.pdf`;

  for (let attempt = 1; attempt <= PDF_MAX_ATTEMPTS; attempt++) {
    try {
      const buffer = await renderRequestPdf(request);
      await putObject(key, buffer, 'application/pdf');
      await RequestModel.updateRequest(requestId, {
        pdfPath:        key,
        pdfGeneratedAt: new Date(),
      });
      return;
    } catch (err) {
      console.error(`[pdf] attempt ${attempt}/${PDF_MAX_ATTEMPTS} failed for request ${requestId}:`, err);
      if (attempt < PDF_MAX_ATTEMPTS) await delay(PDF_RETRY_DELAY_MS);
    }
  }
}
