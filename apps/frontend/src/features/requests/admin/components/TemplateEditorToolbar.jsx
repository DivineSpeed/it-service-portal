/**
 * TemplateEditorToolbar — Word-like ribbon for TemplateEditor.
 * Text formatting only for now (6F1) — variable/table/image controls are
 * added in 6F2/6F3.
 */

import { Select, Tooltip } from 'antd';
import {
  BoldOutlined,
  ItalicOutlined,
  UnderlineOutlined,
  UnorderedListOutlined,
  OrderedListOutlined,
  AlignLeftOutlined,
  AlignCenterOutlined,
  AlignRightOutlined,
  UndoOutlined,
  RedoOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import './TemplateEditorToolbar.css';

function ToolbarButton({ tooltip, active, disabled, onClick, children }) {
  return (
    <Tooltip title={tooltip}>
      <button
        type="button"
        className={['template-editor-toolbar__btn', active ? 'template-editor-toolbar__btn--active' : ''].join(' ')}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
      >
        {children}
      </button>
    </Tooltip>
  );
}

export default function TemplateEditorToolbar({ editor }) {
  const { t } = useTranslation('requests');

  const activeHeadingLevel = [1, 2, 3].find((level) => editor.isActive('heading', { level }));
  const headingValue = activeHeadingLevel ? `h${activeHeadingLevel}` : 'p';

  function handleHeadingChange(value) {
    if (value === 'p') {
      editor.chain().focus().setParagraph().run();
    } else {
      editor.chain().focus().toggleHeading({ level: Number(value.slice(1)) }).run();
    }
  }

  return (
    <div className="template-editor-toolbar">
      <ToolbarButton tooltip={t('catalog.template.undo')} disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>
        <UndoOutlined />
      </ToolbarButton>
      <ToolbarButton tooltip={t('catalog.template.redo')} disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>
        <RedoOutlined />
      </ToolbarButton>

      <div className="template-editor-toolbar__divider" />

      <Select
        size="small"
        className="template-editor-toolbar__heading-select"
        value={headingValue}
        onChange={handleHeadingChange}
        options={[
          { value: 'p',  label: t('catalog.template.paragraph') },
          { value: 'h1', label: t('catalog.template.heading1') },
          { value: 'h2', label: t('catalog.template.heading2') },
          { value: 'h3', label: t('catalog.template.heading3') },
        ]}
      />

      <div className="template-editor-toolbar__divider" />

      <ToolbarButton tooltip={t('catalog.template.bold')} active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
        <BoldOutlined />
      </ToolbarButton>
      <ToolbarButton tooltip={t('catalog.template.italic')} active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <ItalicOutlined />
      </ToolbarButton>
      <ToolbarButton tooltip={t('catalog.template.underline')} active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
        <UnderlineOutlined />
      </ToolbarButton>
      <ToolbarButton tooltip={t('catalog.template.blockquote')} active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
        <span className="template-editor-toolbar__quote-glyph">&rdquo;</span>
      </ToolbarButton>

      <div className="template-editor-toolbar__divider" />

      <ToolbarButton tooltip={t('catalog.template.bulletList')} active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        <UnorderedListOutlined />
      </ToolbarButton>
      <ToolbarButton tooltip={t('catalog.template.orderedList')} active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        <OrderedListOutlined />
      </ToolbarButton>

      <div className="template-editor-toolbar__divider" />

      <ToolbarButton tooltip={t('catalog.template.alignLeft')} active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()}>
        <AlignLeftOutlined />
      </ToolbarButton>
      <ToolbarButton tooltip={t('catalog.template.alignCenter')} active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()}>
        <AlignCenterOutlined />
      </ToolbarButton>
      <ToolbarButton tooltip={t('catalog.template.alignRight')} active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()}>
        <AlignRightOutlined />
      </ToolbarButton>
    </div>
  );
}
