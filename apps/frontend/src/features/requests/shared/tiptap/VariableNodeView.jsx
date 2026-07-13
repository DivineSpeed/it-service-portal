/**
 * VariableNodeView — interactive chip rendered inside the admin TemplateEditor
 * for a `variable` node. Click-to-configure: reopens VariableConfigModal
 * pre-filled with this node's current attrs via VariableNodeViewContext.
 * Only used by the editable editor — read-only rendering (DocumentPreview,
 * eventual PDF) uses the node's plain `renderHTML()` instead.
 */

import { useContext } from 'react';
import { NodeViewWrapper } from '@tiptap/react';
import { useTranslation } from 'react-i18next';
import { VariableNodeViewContext } from './VariableEditorContext';
import './VariableNodeView.css';

export default function VariableNodeView({ node, updateAttributes, deleteNode }) {
  const { t } = useTranslation('requests');
  const ctx = useContext(VariableNodeViewContext);
  const { label, owner, required } = node.attrs;

  function handleOpen(e) {
    e.preventDefault();
    e.stopPropagation();
    ctx?.onConfigure({ attrs: node.attrs, updateAttributes, deleteNode });
  }

  return (
    <NodeViewWrapper
      as="span"
      className="variable-nodeview"
      contentEditable={false}
      onClick={handleOpen}
      onContextMenu={handleOpen}
    >
      <span className="variable-nodeview__label">
        {label || t('catalog.template.untitledVariable')}
      </span>
      {required && <span className="variable-nodeview__required">*</span>}
      <span className="variable-nodeview__owner">{t(`stepTypes.${owner}`, { defaultValue: owner })}</span>
    </NodeViewWrapper>
  );
}
