/**
 * approval-trailer.js — server-side twin of
 * apps/frontend/src/features/requests/shared/tiptap/approvalTrailer.js's
 * `buildApprovalTrailerHtml()`, so the PDF and every live preview render an
 * identical trailer. Same HTML/CSS classes, same escaping discipline (raw
 * string building, not ProseMirror's safe array convention — every
 * interpolated free-text value MUST go through `escapeHtml()`).
 *
 * No backend i18n exists (nor is one needed) — the archived document is a
 * fixed artifact of the template's own language, not the viewer's UI
 * language, so labels are hardcoded in French to match the templates
 * themselves (all transcribed from French paper forms).
 */

import { CHAIN_STEP_SEQUENCES } from './approval-chain.js';

// Abbreviated ("Responsable" -> "Resp.") to fit the 2-per-row trailer card
// without wrapping to two lines.
const STEP_TYPE_LABELS = {
  REQUESTER:        'Employé',
  LINE_MANAGER:     'Resp. hiérarchique',
  GENERAL_DIRECTOR: 'Direction générale',
  INFO_RESP_DICK:   'Resp. IT — Dick',
  INFO_RESP_PGH:    'Resp. IT — PGH',
};

const STATUS_LABELS = {
  PENDING:  'En attente',
  WAITING:  'En file',
  APPROVED: 'Approuvée',
  REJECTED: 'Rejetée',
  SKIPPED:  'Ignorée',
};

// High-contrast glyphs for black-and-white printing — a decided outcome
// should be readable at a glance even with color entirely stripped out.
const STATUS_ICON = {
  APPROVED: '✓',
  REJECTED: '✗',
  SKIPPED:  '⊘',
};
const SUBMITTED_ICON = '➔';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

// Keeps the last 3 digits visible, masks the rest — see the frontend twin
// for the full rationale.
function maskCin(cin) {
  if (!cin) return null;
  const str = String(cin);
  return str.length <= 3 ? str : '*'.repeat(str.length - 3) + str.slice(-3);
}

function shortAuditId(id) {
  return id ? String(id).slice(0, 8) : null;
}

function formatDateTime(value) {
  if (!value) return null;
  return new Date(value).toLocaleString('fr-FR', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

/**
 * A SKIPPED step will never be decided (the chain ended before reaching it —
 * e.g. an earlier rejection) — "Signature en attente" is misleading there
 * since nothing is actually pending. Every other no-signature case
 * (WAITING/PENDING/REJECTED-without-one) genuinely still awaits a decision.
 */
function signatureBlockHtml(status, signatureImage, roleLabel) {
  if (signatureImage) {
    return `<img class="approval-trailer__signature" src="${escapeHtml(signatureImage)}" alt="${roleLabel}" />`;
  }
  if (status === 'SKIPPED') {
    return '<div class="approval-trailer__signature-placeholder">Sans objet</div>';
  }
  return '<div class="approval-trailer__signature-placeholder">Signature en attente</div>';
}

function auditIdHtml(auditId) {
  const short = shortAuditId(auditId);
  return short ? `<div class="approval-trailer__audit-id">ID : ${escapeHtml(short)}</div>` : '';
}

function renderStep({ stepType, status, approverName, approverJobTitle, approverCin, decidedAt, signatureImage, auditId }) {
  const roleLabel = escapeHtml(STEP_TYPE_LABELS[stepType] ?? stepType);
  const jobTitleHtml = approverJobTitle
    ? `<span class="approval-trailer__jobtitle">${escapeHtml(approverJobTitle)}</span>`
    : '';
  const statusLabel = STATUS_LABELS[status] ?? STATUS_LABELS.WAITING;
  const icon = STATUS_ICON[status];
  const statusHtml = escapeHtml(icon ? `${icon} ${statusLabel}` : statusLabel);
  const name = approverName ? escapeHtml(approverName) : '—';
  const maskedCin = maskCin(approverCin);
  const cinHtml = maskedCin ? `<span class="approval-trailer__cin">${escapeHtml(maskedCin)}</span>` : '';
  const dateHtml = decidedAt
    ? `<div class="approval-trailer__date">${escapeHtml(formatDateTime(decidedAt))}</div>`
    : '';
  const signatureHtml = signatureBlockHtml(status, signatureImage, roleLabel);

  return `
    <div class="approval-trailer__step approval-trailer__step--${escapeHtml(status.toLowerCase())}">
      <div class="approval-trailer__role">${roleLabel}${jobTitleHtml}</div>
      <div class="approval-trailer__approver">${name}${cinHtml}</div>
      <div class="approval-trailer__status">${statusHtml}</div>
      ${dateHtml}
      ${signatureHtml}
      ${auditIdHtml(auditId)}
    </div>
  `;
}

/**
 * The employee row's "audit id" is the request's own id (truncated), since
 * submission isn't a decision with its own ApprovalStep row.
 */
function renderEmployeeStep({ requesterName, requesterJobTitle, requesterCin, submittedAt, employeeSignatureImage, requestId }) {
  const roleLabel = escapeHtml(STEP_TYPE_LABELS.REQUESTER);
  const jobTitleHtml = requesterJobTitle
    ? `<span class="approval-trailer__jobtitle">${escapeHtml(requesterJobTitle)}</span>`
    : '';
  const isSubmitted = Boolean(submittedAt);
  const statusLabel = isSubmitted ? 'Soumis' : STATUS_LABELS.WAITING;
  const statusHtml = isSubmitted ? `${SUBMITTED_ICON} ${statusLabel}` : statusLabel;
  const name = requesterName ? escapeHtml(requesterName) : '—';
  const maskedCin = maskCin(requesterCin);
  const cinHtml = maskedCin ? `<span class="approval-trailer__cin">${escapeHtml(maskedCin)}</span>` : '';
  const dateHtml = isSubmitted
    ? `<div class="approval-trailer__date">${escapeHtml(formatDateTime(submittedAt))}</div>`
    : '';
  const signatureHtml = signatureBlockHtml(isSubmitted ? 'APPROVED' : 'WAITING', employeeSignatureImage, roleLabel);

  return `
    <div class="approval-trailer__step${isSubmitted ? ' approval-trailer__step--approved' : ''}">
      <div class="approval-trailer__role">${roleLabel}${jobTitleHtml}</div>
      <div class="approval-trailer__approver">${name}${cinHtml}</div>
      <div class="approval-trailer__status">${escapeHtml(statusHtml)}</div>
      ${dateHtml}
      ${signatureHtml}
      ${isSubmitted ? auditIdHtml(requestId) : ''}
    </div>
  `;
}

/**
 * @param {object} params
 * @param {Array}  params.approvalSteps — real ApprovalStep records
 * @param {string} params.chainPreset — RequestType.approvalChainPreset, used only when approvalSteps is empty
 * @param {string} [params.requesterName]
 * @param {string} [params.requesterJobTitle]
 * @param {string} [params.requesterCin]
 * @param {string|Date} [params.submittedAt]
 * @param {string} [params.employeeSignatureImage]
 * @param {string} [params.requestId]
 */
export function buildApprovalTrailerHtml({
  approvalSteps, chainPreset, requesterName, requesterJobTitle, requesterCin,
  submittedAt, employeeSignatureImage, requestId,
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

  if (!steps.length && !submittedAt) return '';

  const employeeHtml = submittedAt
    ? renderEmployeeStep({ requesterName, requesterJobTitle, requesterCin, submittedAt, employeeSignatureImage, requestId })
    : '';
  const stepsHtml = steps.map((step) => renderStep(step)).join('');

  return `
    <div class="approval-trailer">
      <div class="approval-trailer__title">Signatures</div>
      <div class="approval-trailer__steps">
        ${employeeHtml}
        ${stepsHtml}
      </div>
    </div>
  `;
}
