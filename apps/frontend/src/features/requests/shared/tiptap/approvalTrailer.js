/**
 * Approval trailer — auto-generated sign-off block appended after the TipTap
 * document body in DocumentPreview, built from live ApprovalStep records
 * (or, before submission, a preview of the steps the chain preset implies).
 *
 * Unlike the Variable node's renderHTML() (ProseMirror's safe array-based DOM
 * convention), this builds raw HTML strings from free-text approver names and
 * comments — every interpolated value MUST go through escapeHtml().
 *
 * Mirrored on the backend (apps/backend/src/lib/approval-trailer.js) for the
 * PDF pipeline, so the PDF and every live preview render an identical trailer.
 */

import { CHAIN_STEP_SEQUENCES } from '../../../../constants/requests/approvalChain';

const STATUS_LABEL_KEY = {
  PENDING:  'timeline.statusPending',
  WAITING:  'timeline.statusWaiting',
  APPROVED: 'timeline.statusApproved',
  REJECTED: 'timeline.statusRejected',
  SKIPPED:  'timeline.statusSkipped',
};

// Trailer-only abbreviated role labels — the shared `stepTypes.*` i18n keys
// (used elsewhere: timeline, queue columns, approval presets page) stay
// full-length; only this narrow 2-per-row card needs "Responsable" trimmed
// to fit without wrapping. Hardcoded French like every other bit of document
// content here (labels, static text) — the archived document doesn't follow
// the viewer's own UI language toggle.
const STEP_TYPE_LABEL_SHORT = {
  REQUESTER:        'Employé',
  LINE_MANAGER:     'Resp. hiérarchique',
  GENERAL_DIRECTOR: 'Direction générale',
  INFO_RESP_DICK:   'Resp. IT — Dick',
  INFO_RESP_PGH:    'Resp. IT — PGH',
};

// High-contrast glyphs for black-and-white printing — a decided outcome
// should be readable at a glance even with color entirely stripped out.
const STATUS_ICON = {
  APPROVED: '✓', // ✓
  REJECTED: '✗', // ✗
  SKIPPED:  '⊘', // ⊘
};
const SUBMITTED_ICON = '➔'; // ➔

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// Keeps the last 3 digits visible, masks the rest — a printed audit trail
// shouldn't carry a full national ID in the clear, but the tail is enough for
// someone holding the physical form to cross-check identity against a system
// lookup. Short/malformed values are returned as-is rather than fully masked.
function maskCin(cin) {
  if (!cin) return null;
  const str = String(cin);
  return str.length <= 3 ? str : '*'.repeat(str.length - 3) + str.slice(-3);
}

function shortAuditId(id) {
  return id ? String(id).slice(0, 8) : null;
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

function auditIdHtml(auditId, t) {
  const short = shortAuditId(auditId);
  return short
    ? `<div class="approval-trailer__audit-id">${escapeHtml(t('approvalTrailer.auditId', { id: short }))}</div>`
    : '';
}

function renderStep({ stepType, status, approverName, approverJobTitle, approverCin, decidedAt, signatureImage, auditId }, t) {
  const roleLabel = escapeHtml(STEP_TYPE_LABEL_SHORT[stepType] ?? stepType);
  const jobTitleHtml = approverJobTitle
    ? `<span class="approval-trailer__jobtitle">${escapeHtml(approverJobTitle)}</span>`
    : '';
  const statusLabel = escapeHtml(t(STATUS_LABEL_KEY[status] ?? 'timeline.statusWaiting'));
  const icon = STATUS_ICON[status];
  const statusHtml = icon ? `${icon} ${statusLabel}` : statusLabel;
  const name = approverName ? escapeHtml(approverName) : '—';
  const maskedCin = maskCin(approverCin);
  const cinHtml = maskedCin ? `<span class="approval-trailer__cin">${escapeHtml(maskedCin)}</span>` : '';
  const dateHtml = decidedAt
    ? `<div class="approval-trailer__date">${escapeHtml(formatTrailerDateTime(decidedAt))}</div>`
    : '';
  const signatureHtml = signatureBlockHtml({ status, signatureImage, roleLabel }, t);

  return `
    <div class="approval-trailer__step approval-trailer__step--${escapeHtml(status.toLowerCase())}">
      <div class="approval-trailer__role">${roleLabel}${jobTitleHtml}</div>
      <div class="approval-trailer__approver">${name}${cinHtml}</div>
      <div class="approval-trailer__status">${statusHtml}</div>
      ${dateHtml}
      ${signatureHtml}
      ${auditIdHtml(auditId, t)}
    </div>
  `;
}

/**
 * The employee's own sign-off — automatic and engine-level (mirrors an
 * approver's row), not authored in the template. Rendered once the request
 * has actually been submitted, or as an always-pending preview in the admin
 * Template Creator (no `submittedAt` there — nothing has actually happened
 * yet, same as the WAITING approver-step previews below). Its "audit id" is
 * the request's own id (truncated) rather than an ApprovalStep row, since
 * submission isn't a decision with its own step record.
 */
function renderEmployeeStep({ requesterName, requesterJobTitle, requesterCin, submittedAt, employeeSignatureImage, requestId }, t) {
  const roleLabel = escapeHtml(STEP_TYPE_LABEL_SHORT.REQUESTER);
  const jobTitleHtml = requesterJobTitle
    ? `<span class="approval-trailer__jobtitle">${escapeHtml(requesterJobTitle)}</span>`
    : '';
  const isSubmitted = Boolean(submittedAt);
  const statusLabel = escapeHtml(t(isSubmitted ? 'approvalTrailer.requesterStatus' : 'timeline.statusWaiting'));
  const statusHtml = isSubmitted ? `${SUBMITTED_ICON} ${statusLabel}` : statusLabel;
  const name = requesterName ? escapeHtml(requesterName) : '—';
  const maskedCin = maskCin(requesterCin);
  const cinHtml = maskedCin ? `<span class="approval-trailer__cin">${escapeHtml(maskedCin)}</span>` : '';
  const dateHtml = isSubmitted
    ? `<div class="approval-trailer__date">${escapeHtml(formatTrailerDateTime(submittedAt))}</div>`
    : '';
  const signatureHtml = signatureBlockHtml(
    { status: isSubmitted ? 'APPROVED' : 'WAITING', signatureImage: employeeSignatureImage, roleLabel },
    t,
  );

  return `
    <div class="approval-trailer__step${isSubmitted ? ' approval-trailer__step--approved' : ''}">
      <div class="approval-trailer__role">${roleLabel}${jobTitleHtml}</div>
      <div class="approval-trailer__approver">${name}${cinHtml}</div>
      <div class="approval-trailer__status">${statusHtml}</div>
      ${dateHtml}
      ${signatureHtml}
      ${isSubmitted ? auditIdHtml(requestId, t) : ''}
    </div>
  `;
}

/**
 * @param {object} params
 * @param {Array}  params.approvalSteps — real ApprovalStep records (may be empty/undefined pre-submission)
 * @param {string} params.chainPreset — RequestType.approvalChainPreset, used only when approvalSteps is empty
 * @param {Function} params.t — i18next translator bound to the 'requests' namespace
 * @param {string} [params.requesterName] — requester's full name, for the automatic employee row
 * @param {string} [params.requesterJobTitle] — shown next to "Employé" (role)
 * @param {string} [params.requesterCin] — masked before rendering, next to the requester's name
 * @param {string|Date} [params.submittedAt] — when set, the request has been submitted and the employee row renders
 * @param {string} [params.employeeSignatureImage] — the employee's signature snapshot URL
 * @param {string} [params.requestId] — used as the employee row's own audit id (no ApprovalStep backs a submission)
 * @param {boolean} [params.showEmployeeRow] — force the employee row to render as a pending
 *   preview even without `submittedAt` — used by the admin Template Creator so it shows the same
 *   employee sign-off block it already previews for approvers, before any real request exists
 */
export function buildApprovalTrailerHtml({
  approvalSteps, chainPreset, t, requesterName, requesterJobTitle, requesterCin,
  submittedAt, employeeSignatureImage, requestId, showEmployeeRow,
}) {
  const steps = approvalSteps?.length
    ? approvalSteps.map((s) => ({
      stepType:         s.stepType,
      status:           s.status,
      approverName:     s.approver?.fullName ?? null,
      approverJobTitle: s.approver?.jobTitle ?? null,
      approverCin:      s.approver?.cin ?? null,
      decidedAt:        s.decidedAt,
      signatureImage:   s.signatureImage,
      auditId:          s.id ?? null,
    }))
    : (CHAIN_STEP_SEQUENCES[chainPreset] ?? []).map((stepType) => ({
      stepType, status: 'WAITING', approverName: null, approverJobTitle: null, approverCin: null,
      decidedAt: null, signatureImage: null, auditId: null,
    }));

  const showEmployee = Boolean(submittedAt) || showEmployeeRow;
  if (!steps.length && !showEmployee) return '';

  const employeeHtml = showEmployee
    ? renderEmployeeStep({ requesterName, requesterJobTitle, requesterCin, submittedAt, employeeSignatureImage, requestId }, t)
    : '';
  const stepsHtml = steps.map((step) => renderStep(step, t)).join('');

  return `
    <div class="approval-trailer">
      <div class="approval-trailer__title">${escapeHtml(t('approvalTrailer.title'))}</div>
      <div class="approval-trailer__steps">
        ${employeeHtml}
        ${stepsHtml}
      </div>
    </div>
  `;
}
