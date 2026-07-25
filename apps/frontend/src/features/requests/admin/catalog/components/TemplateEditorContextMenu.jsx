/**
 * TemplateEditorContextMenu — replaces the browser's default right-click menu
 * inside the editor canvas with document-relevant actions. A variable chip's
 * own right-click is handled separately (VariableNodeView reopens its config
 * modal directly) — this menu only ever appears for the rest of the canvas:
 * inside a table (row/column ops) or anywhere else (insert shortcuts).
 */

import { useEffect } from 'react';
import { Menu } from 'antd';
import { useTranslation } from 'react-i18next';
import './TemplateEditorContextMenu.css';

export default function TemplateEditorContextMenu({ editor, position, onClose, onInsertVariable }) {
  const { t } = useTranslation('requests');

  useEffect(() => {
    document.addEventListener('click', onClose);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', onClose);
      document.removeEventListener('keydown', handleKeyDown);
    };

    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
  }, [onClose]);

  const inTable = editor.isActive('table');

  function run(action) {
    action();
    onClose();
  }

  const items = inTable
    ? [
      { key: 'addRowAfter', label: t('catalog.template.addRow'), onClick: () => run(() => editor.chain().focus().addRowAfter().run()) },
      { key: 'addColumnAfter', label: t('catalog.template.addColumn'), onClick: () => run(() => editor.chain().focus().addColumnAfter().run()) },
      { type: 'divider' },
      { key: 'deleteRow', danger: true, label: t('catalog.template.deleteRow'), onClick: () => run(() => editor.chain().focus().deleteRow().run()) },
      { key: 'deleteColumn', danger: true, label: t('catalog.template.deleteColumn'), onClick: () => run(() => editor.chain().focus().deleteColumn().run()) },
      { key: 'deleteTable', danger: true, label: t('catalog.template.deleteTable'), onClick: () => run(() => editor.chain().focus().deleteTable().run()) },
    ]
    : [
      { key: 'insertVariable', label: t('catalog.template.insertVariable'), onClick: () => run(onInsertVariable) },
      { key: 'insertTable', label: t('catalog.template.insertTable'), onClick: () => run(() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()) },
      { key: 'insertRule', label: t('catalog.template.horizontalRule'), onClick: () => run(() => editor.chain().focus().setHorizontalRule().run()) },
    ];

  return (
    <div
      className="template-editor-context-menu"
      style={{ left: position.x, top: position.y }}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Menu items={items} selectable={false} />
    </div>
  );
}
