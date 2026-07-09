/**
 * TemplateEditor — editable TipTap instance for a RequestType's `formTemplate`.
 * The canvas reuses `DocumentPreview.css`'s `.document-preview` class so the
 * editing view and the read-only fill/PDF preview stay visually identical.
 */

import { useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { useTranslation } from 'react-i18next';
import { templateExtensions } from '../../shared/tiptap/extensions';
import { EMPTY_DOC } from '../../shared/tiptap/template';
import { buildApprovalTrailerHtml } from '../../shared/tiptap/approvalTrailer';
import TemplateEditorToolbar from './TemplateEditorToolbar';
import '../../shared/DocumentPreview.css';
import './TemplateEditor.css';

export default function TemplateEditor({ content, onChange, chainPreset, editable = true }) {
  const { t } = useTranslation('requests');

  const editor = useEditor({
    extensions: templateExtensions,
    content: content ?? EMPTY_DOC,
    editable,
    onUpdate: ({ editor: e }) => onChange?.(e.getJSON()),
  });

  const trailerHtml = useMemo(
    () => buildApprovalTrailerHtml({ chainPreset, t }),
    [chainPreset, t],
  );

  if (!editor) return null;

  return (
    <div className="template-editor">
      {editable && <TemplateEditorToolbar editor={editor} />}
      <div className="template-editor__canvas-wrap">
        <div className="document-preview template-editor__canvas">
          <EditorContent editor={editor} />
          {trailerHtml && (
            <>
              <div className="template-editor__trailer-caption">{t('catalog.template.trailerPreviewHint')}</div>
              <div
                className="template-editor__trailer-preview"
                // eslint-disable-next-line react/no-danger
                dangerouslySetInnerHTML={{ __html: trailerHtml }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
