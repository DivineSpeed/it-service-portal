/**
 * TemplateEditor — editable TipTap instance for a RequestType's `formTemplate`.
 * The canvas reuses `DocumentPreview.css`'s `.document-preview` class so the
 * editing view and the read-only fill/PDF preview stay visually identical.
 */

import { useMemo, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import { useTranslation } from 'react-i18next';
import { templateExtensions } from '../../../shared/tiptap/extensions';
import { EMPTY_DOC, extractVariables } from '../../../shared/tiptap/template';
import { buildApprovalTrailerHtml } from '../../../shared/tiptap/approvalTrailer';
import { VariableNodeViewContext } from '../../../shared/tiptap/VariableEditorContext';
import VariableConfigModal from '../../../shared/tiptap/VariableConfigModal';
import TemplateEditorToolbar from './TemplateEditorToolbar';
import TemplateEditorContextMenu from './TemplateEditorContextMenu';
import '../../../shared/components/DocumentPreview.css';
import './TemplateEditor.css';

export default function TemplateEditor({ content, onChange, chainPreset, editable = true }) {
  const { t } = useTranslation('requests');
  const [configTarget, setConfigTarget] = useState(null);
  const [contextMenuPos, setContextMenuPos] = useState(null);

  const editor = useEditor({
    extensions: templateExtensions,
    content: content ?? EMPTY_DOC,
    editable,
    onUpdate: ({ editor: e }) => onChange?.(e.getJSON()),
  });

  const trailerHtml = useMemo(
    () => buildApprovalTrailerHtml({ chainPreset, t, showEmployeeRow: true }),
    [chainPreset, t],
  );

  const nodeViewContextValue = useMemo(() => ({
    onConfigure: (target) => setConfigTarget(target),
  }), []);

  if (!editor) return null;

  function handleConfigSubmit(attrs) {
    if (configTarget?.updateAttributes) {
      configTarget.updateAttributes(attrs);
    } else {
      editor.chain().focus().insertContent({ type: 'variable', attrs }).run();
    }
    setConfigTarget(null);
  }

  function handleConfigDelete() {
    configTarget?.deleteNode?.();
    setConfigTarget(null);
  }

  function handleInsertVariable() {
    setConfigTarget({ attrs: null, updateAttributes: null, deleteNode: null });
  }

  function handleContextMenu(e) {
    e.preventDefault();
    setContextMenuPos({ x: e.clientX, y: e.clientY });
  }

  const existingVariables = extractVariables(editor.getJSON());

  return (
    <div className="template-editor">
      {editable && (
        <TemplateEditorToolbar editor={editor} onInsertVariable={handleInsertVariable} />
      )}
      <div className="template-editor__canvas-wrap">
        <div
          className="document-preview template-editor__canvas"
          onContextMenu={editable ? handleContextMenu : undefined}
        >
          <VariableNodeViewContext.Provider value={nodeViewContextValue}>
            <EditorContent editor={editor} />
          </VariableNodeViewContext.Provider>
          {trailerHtml && (
            <div
              className="template-editor__trailer-preview"
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: trailerHtml }}
            />
          )}
        </div>
      </div>

      {editable && (
        <VariableConfigModal
          open={Boolean(configTarget)}
          editing={configTarget?.attrs ?? null}
          chainPreset={chainPreset}
          existingVariables={existingVariables}
          onSubmit={handleConfigSubmit}
          onCancel={() => setConfigTarget(null)}
          onDelete={handleConfigDelete}
        />
      )}

      {editable && contextMenuPos && (
        <TemplateEditorContextMenu
          editor={editor}
          position={contextMenuPos}
          onClose={() => setContextMenuPos(null)}
          onInsertVariable={handleInsertVariable}
        />
      )}
    </div>
  );
}
