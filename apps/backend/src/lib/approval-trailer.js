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

const STEP_TYPE_LABELS = {
  REQUESTER:        'Employé',
  LINE_MANAGER:     'Responsable hiérarchique',
  GENERAL_DIRECTOR: 'Direction générale',
  INFO_RESP_DICK:   'Responsable IT — Dick',
  INFO_RESP_PGH:    'Responsable IT — PGH',
};

const STATUS_LABELS = {
  PENDING:  'En attente',
  WAITING:  'En file',
  APPROVED: 'Approuvée',
  REJECTED: 'Rejetée',
  SKIPPED:  'Ignorée',
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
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

function renderStep({ stepType, status, approverName, decidedAt, signatureImage }) {
  const roleLabel = escapeHtml(STEP_TYPE_LABELS[stepType] ?? stepType);
  const statusLabel = escapeHtml(STATUS_LABELS[status] ?? STATUS_LABELS.WAITING);
  const name = approverName ? escapeHtml(approverName) : '—';
  const dateHtml = decidedAt
    ? `<div class="approval-trailer__date">${escapeHtml(formatDateTime(decidedAt))}</div>`
    : '';
  const signatureHtml = signatureBlockHtml(status, signatureImage, roleLabel);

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

function renderEmployeeStep({ requesterName, submittedAt, employeeSignatureImage }) {
  const roleLabel = escapeHtml(STEP_TYPE_LABELS.REQUESTER);
  const isSubmitted = Boolean(submittedAt);
  const statusLabel = isSubmitted ? 'Soumis' : STATUS_LABELS.WAITING;
  const name = requesterName ? escapeHtml(requesterName) : '—';
  const dateHtml = isSubmitted
    ? `<div class="approval-trailer__date">${escapeHtml(formatDateTime(submittedAt))}</div>`
    : '';
  const signatureHtml = signatureBlockHtml(isSubmitted ? 'APPROVED' : 'WAITING', employeeSignatureImage, roleLabel);

  return `
    <div class="approval-trailer__step${isSubmitted ? ' approval-trailer__step--approved' : ''}">
      <div class="approval-trailer__role">${roleLabel}</div>
      <div class="approval-trailer__approver">${name}</div>
      <div class="approval-trailer__status">${escapeHtml(statusLabel)}</div>
      ${dateHtml}
      ${signatureHtml}
    </div>
  `;
}

/**
 * @param {object} params
 * @param {Array}  params.approvalSteps — real ApprovalStep records
 * @param {string} params.chainPreset — RequestType.approvalChainPreset, used only when approvalSteps is empty
 * @param {string} [params.requesterName]
 * @param {string|Date} [params.submittedAt]
 * @param {string} [params.employeeSignatureImage]
 */
export function buildApprovalTrailerHtml({
  approvalSteps, chainPreset, requesterName, submittedAt, employeeSignatureImage,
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

  if (!steps.length && !submittedAt) return '';

  const employeeHtml = submittedAt
    ? renderEmployeeStep({ requesterName, submittedAt, employeeSignatureImage })
    : '';
  const approverStepsHtml = steps.length
    ? `
      <div class="approval-trailer__title">Signatures d'approbation</div>
      <div class="approval-trailer__steps">
        ${steps.map((step) => renderStep(step)).join('')}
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
