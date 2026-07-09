/**
 * renderPreview.js — TipTap doc + current formData -> read-only preview HTML.
 * Same `generateHTML` call will be reused server-side for PDF generation
 * (Phase 6E) so the live preview and the final PDF stay pixel-consistent.
 */

import { generateHTML } from '@tiptap/html';
import { templateExtensions } from './extensions';
import { mergeFormDataIntoDoc } from './template';

export function renderTemplatePreviewHtml(doc, formData) {
  if (!doc) return '';
  const merged = mergeFormDataIntoDoc(doc, formData);
  return generateHTML(merged, templateExtensions);
}
