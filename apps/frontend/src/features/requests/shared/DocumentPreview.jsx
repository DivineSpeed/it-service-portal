/**
 * DocumentPreview — read-only rendering of a request-type template with
 * current formData merged in. Shared by the employee's live preview
 * (NewRequestPage) and, from Phase 6D on, the approver's split-screen view —
 * same `generateHTML()` call the PDF pipeline will reuse (Phase 6E), so the
 * preview and the final PDF stay pixel-consistent.
 */

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { renderTemplatePreviewHtml } from './tiptap/renderPreview';
import { buildApprovalTrailerHtml } from './tiptap/approvalTrailer';
import './DocumentPreview.css';

export default function DocumentPreview({ formTemplate, formData, approvalSteps, chainPreset }) {
  const { t } = useTranslation('requests');

  const html = useMemo(
    () => renderTemplatePreviewHtml(formTemplate, formData)
      + buildApprovalTrailerHtml({ approvalSteps, chainPreset, t }),
    [formTemplate, formData, approvalSteps, chainPreset, t],
  );

  return (
    <div
      className="document-preview"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
