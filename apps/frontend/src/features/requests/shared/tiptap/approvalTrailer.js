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
import { formatDateTime } from '../../../../utils/format';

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

function renderStep({ stepType, status, approverName, decidedAt, signatureImage }, t) {
  const roleLabel = escapeHtml(t(`stepTypes.${stepType}`, { defaultValue: stepType }));
  const statusLabel = escapeHtml(t(STATUS_LABEL_KEY[status] ?? 'timeline.statusWaiting'));
  const name = approverName ? escapeHtml(approverName) : '—';
  const dateHtml = decidedAt
    ? `<div class="approval-trailer__date">${escapeHtml(formatDateTime(decidedAt))}</div>`
    : '';
  const signatureHtml = signatureImage
    ? `<img class="approval-trailer__signature" src="${escapeHtml(signatureImage)}" alt="${roleLabel}" />`
    : `<div class="approval-trailer__signature-placeholder">${escapeHtml(t('approvalTrailer.signaturePending'))}</div>`;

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
 * @param {object} params
 * @param {Array}  params.approvalSteps — real ApprovalStep records (may be empty/undefined pre-submission)
 * @param {string} params.chainPreset — RequestType.approvalChainPreset, used only when approvalSteps is empty
 * @param {Function} params.t — i18next translator bound to the 'requests' namespace
 */
export function buildApprovalTrailerHtml({ approvalSteps, chainPreset, t }) {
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

  if (!steps.length) return '';

  return `
    <div class="approval-trailer">
      <div class="approval-trailer__title">${escapeHtml(t('approvalTrailer.title'))}</div>
      <div class="approval-trailer__steps">
        ${steps.map((step) => renderStep(step, t)).join('')}
      </div>
    </div>
  `;
}
