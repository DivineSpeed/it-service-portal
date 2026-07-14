/**
 * Approval trailer — auto-generated sign-off block appended after the TipTap
 * document body in DocumentPreview, built from live ApprovalStep records
 * (or, before submission, a preview of the steps the chain preset implies).
 *
 * Unlike the Variable node's renderHTML() (ProseMirror's safe array-based DOM
 * convention), this builds raw HTML strings from free-text approver names and
 * comments — every interpolated value MUST go through escapeHtml().
 *
 * Mirrored on the backend (apps/backend/src/lib/approval-trailer.js) when the
 * PDF pipeline (Phase 6E) is built, so the PDF and every live preview render
 * an identical trailer.
 */

import { CHAIN_STEP_SEQUENCES } from '../../../../constants/approvalChain';

const STATUS_LABEL_KEY = {
  PENDING:  'timeline.statusPending',
  WAITING:  'timeline.statusWaiting',
  APPROVED: 'timeline.statusApproved',
  REJECTED: 'timeline.statusRejected',
  SKIPPED:  'timeline.statusSkipped',
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// The trailer is archived-document styling, meant to render identically to
// the backend PDF regardless of the viewer's own browser locale — so unlike
// the app's shared formatDateTime() (which deliberately respects the
// viewer's locale elsewhere, e.g. RequestApprovalTimeline), this always
// formats in French, matching approval-trailer.js's hardcoded 'fr-FR'.
function formatTrailerDateTime(value) {
  if (!value) return null;
  return new Date(value).toLocaleString('fr-FR', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/**
 * A SKIPPED step will never be decided (the chain ended before reaching it —
 * e.g. an earlier rejection) — "Signature en attente" ("pending") is
 * misleading there since nothing is actually pending. Every other
 * no-signature case (WAITING/PENDING/REJECTED-without-one) genuinely still
 * awaits a decision, so the "pending" wording stays correct for those.
 */
function signatureBlockHtml({ status, signatureImage, roleLabel }, t) {
  if (signatureImage) {
    return `<img class="approval-trailer__signature" src="${escapeHtml(signatureImage)}" alt="${roleLabel}" />`;
  }
  if (status === 'SKIPPED') {
    return `<div class="approval-trailer__signature-placeholder">${escapeHtml(t('approvalTrailer.signatureNotApplicable'))}</div>`;
  }
  return `<div class="approval-trailer__signature-placeholder">${escapeHtml(t('approvalTrailer.signaturePending'))}</div>`;
}

function renderStep({ stepType, status, approverName, decidedAt, signatureImage }, t) {
  const roleLabel = escapeHtml(t(`stepTypes.${stepType}`, { defaultValue: stepType }));
  const statusLabel = escapeHtml(t(STATUS_LABEL_KEY[status] ?? 'timeline.statusWaiting'));
  const name = approverName ? escapeHtml(approverName) : '—';
  const dateHtml = decidedAt
    ? `<div class="approval-trailer__date">${escapeHtml(formatTrailerDateTime(decidedAt))}</div>`
    : '';
  const signatureHtml = signatureBlockHtml({ status, signatureImage, roleLabel }, t);

  return `
    <div class="approval-trailer__step approval-trailer__step--${escapeHtml(status.toLowerCase())}">
      <div class="approval-trailer__role">${roleLabel}</div>
      <div class="approval-trailer__approver">${name}</div>
      <div class="approval-trailer__status">${statusLabel}</div>
      ${dateHtml}
      ${signatureHtml}
    </div>
  `;
}

/**
 * The employee's own sign-off — automatic and engine-level (mirrors an
 * approver's row), not authored in the template. Rendered once the request
 * has actually been submitted, or as an always-pending preview in the admin
 * Template Creator (no `submittedAt` there — nothing has actually happened
 * yet, same as the WAITING approver-step previews below).
 */
function renderEmployeeStep({ requesterName, submittedAt, employeeSignatureImage }, t) {
  const roleLabel = escapeHtml(t('stepTypes.REQUESTER'));
  const isSubmitted = Boolean(submittedAt);
  const statusLabel = escapeHtml(t(isSubmitted ? 'approvalTrailer.requesterStatus' : 'timeline.statusWaiting'));
  const name = requesterName ? escapeHtml(requesterName) : '—';
  const dateHtml = isSubmitted
    ? `<div class="approval-trailer__date">${escapeHtml(formatTrailerDateTime(submittedAt))}</div>`
    : '';
  const signatureHtml = signatureBlockHtml(
    { status: isSubmitted ? 'APPROVED' : 'WAITING', signatureImage: employeeSignatureImage, roleLabel },
    t,
  );

  return `
    <div class="approval-trailer__step${isSubmitted ? ' approval-trailer__step--approved' : ''}">
      <div class="approval-trailer__role">${roleLabel}</div>
      <div class="approval-trailer__approver">${name}</div>
      <div class="approval-trailer__status">${statusLabel}</div>
      ${dateHtml}
      ${signatureHtml}
    </div>
  `;
}

/**
 * @param {object} params
 * @param {Array}  params.approvalSteps — real ApprovalStep records (may be empty/undefined pre-submission)
 * @param {string} params.chainPreset — RequestType.approvalChainPreset, used only when approvalSteps is empty
 * @param {Function} params.t — i18next translator bound to the 'requests' namespace
 * @param {string} [params.requesterName] — requester's full name, for the automatic employee row
 * @param {string|Date} [params.submittedAt] — when set, the request has been submitted and the employee row renders
 * @param {string} [params.employeeSignatureImage] — the employee's signature snapshot URL
 * @param {boolean} [params.showEmployeeRow] — force the employee row to render as a pending
 *   preview even without `submittedAt` — used by the admin Template Creator so it shows the same
 *   employee sign-off block it already previews for approvers, before any real request exists
 */
export function buildApprovalTrailerHtml({
  approvalSteps, chainPreset, t, requesterName, submittedAt, employeeSignatureImage, showEmployeeRow,
}) {
  const steps = approvalSteps?.length
    ? approvalSteps.map((s) => ({
      stepType:       s.stepType,
      status:         s.status,
      approverName:   s.approver?.fullName ?? null,
      decidedAt:      s.decidedAt,
      signatureImage: s.signatureImage,
    }))
    : (CHAIN_STEP_SEQUENCES[chainPreset] ?? []).map((stepType) => ({
      stepType, status: 'WAITING', approverName: null, decidedAt: null, signatureImage: null,
    }));

  if (!steps.length && !submittedAt && !showEmployeeRow) return '';

  const employeeHtml = (submittedAt || showEmployeeRow)
    ? renderEmployeeStep({ requesterName, submittedAt, employeeSignatureImage }, t)
    : '';
  const approverStepsHtml = steps.length
    ? `
      <div class="approval-trailer__title">${escapeHtml(t('approvalTrailer.title'))}</div>
      <div class="approval-trailer__steps">
        ${steps.map((step) => renderStep(step, t)).join('')}
      </div>
    `
    : '';

  return `
    <div class="approval-trailer">
      ${employeeHtml}
      ${approverStepsHtml}
    </div>
  `;
}
