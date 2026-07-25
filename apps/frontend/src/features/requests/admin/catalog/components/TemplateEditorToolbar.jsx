/**
 * TemplateEditorToolbar — Word-like ribbon for TemplateEditor.
 */

import { useRef, useState } from 'react';
import { ColorPicker, Select, Tooltip, message } from 'antd';
import {
  BoldOutlined,
  ItalicOutlined,
  UnderlineOutlined,
  StrikethroughOutlined,
  FontColorsOutlined,
  FontSizeOutlined,
  HighlightOutlined,
  ClearOutlined,
  UnorderedListOutlined,
  OrderedListOutlined,
  AlignLeftOutlined,
  AlignCenterOutlined,
  AlignRightOutlined,
  UndoOutlined,
  RedoOutlined,
  TagOutlined,
  TableOutlined,
  PictureOutlined,
  MinusOutlined,
  LoadingOutlined,
} from '@ant-design/icons';
import { useTranslation } from 'react-i18next';
import { uploadTemplateAsset } from '../../../../../services/requests/templateAssetsService';
import TableSizePicker from '../../../../../components/TableSizePicker/TableSizePicker';
import './TemplateEditorToolbar.css';

const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const ACCEPTED_TYPES = 'image/png,image/jpeg,image/webp';

// The first entry's value matches `.document-preview`'s actual base
// font-family/-size exactly — so when no explicit mark is set on the
// selection, the Select shows that real option selected instead of a
// separate ambiguous "Default" placeholder.
const FONT_FAMILIES = [
  { value: 'Georgia, "Times New Roman", Times, serif', label: 'catalog.template.fontSerif' },
  { value: 'Arial, Helvetica, sans-serif', label: 'catalog.template.fontSans' },
  { value: '"Courier New", monospace', label: 'catalog.template.fontMono' },
];
const DEFAULT_FONT_FAMILY = FONT_FAMILIES[0].value;

const FONT_SIZES = [
  '8px', '9px', '10px', '11px', '12px', '14px', '16px', '18px', '20px',
  '24px', '28px', '32px', '36px', '40px', '48px', '60px', '72px',
];
const DEFAULT_FONT_SIZE = '14px';

const COLOR_PRESETS = [{
  label: '',
  colors: ['#1c1f26', '#7a2020', '#1f3a5c', '#4a5063', '#0f766e', '#000000'],
}];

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

export default function TemplateEditorToolbar({ editor, onInsertVariable }) {
  const { t } = useTranslation('requests');
  const [msgApi, ctxHolder] = message.useMessage();
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const activeHeadingLevel = [1, 2, 3].find((level) => editor.isActive('heading', { level }));
  const headingValue = activeHeadingLevel ? `h${activeHeadingLevel}` : 'p';
  const fontFamily = editor.getAttributes('textStyle').fontFamily || DEFAULT_FONT_FAMILY;
  const fontSize = editor.getAttributes('textStyle').fontSize || DEFAULT_FONT_SIZE;
  const textColor = editor.getAttributes('textStyle').color || undefined;
  const highlightColor = editor.getAttributes('highlight').color || undefined;

  function handleHeadingChange(value) {
    if (value === 'p') {
      editor.chain().focus().setParagraph().run();
    } else {
      editor.chain().focus().toggleHeading({ level: Number(value.slice(1)) }).run();
    }
  }

  function handleFontFamilyChange(value) {
    if (value === DEFAULT_FONT_FAMILY) {
      editor.chain().focus().unsetFontFamily().run();
    } else {
      editor.chain().focus().setFontFamily(value).run();
    }
  }

  function handleFontSizeChange(value) {
    if (value === DEFAULT_FONT_SIZE) {
      editor.chain().focus().unsetFontSize().run();
    } else {
      editor.chain().focus().setFontSize(value).run();
    }
  }

  async function handleFileSelected(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > MAX_UPLOAD_BYTES) {
      msgApi.error(t('catalog.template.imageTooLarge'));
      return;
    }

    setUploading(true);
    try {
      const { url } = await uploadTemplateAsset(file);
      editor.chain().focus().setImage({ src: url, alt: file.name }).run();
    } catch {
      msgApi.error(t('catalog.template.imageUploadFailed'));
    } finally {
      setUploading(false);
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

      <Select
        size="small"
        className="template-editor-toolbar__font-select"
        aria-label={t('catalog.template.fontFamily')}
        value={fontFamily}
        onChange={handleFontFamilyChange}
        options={FONT_FAMILIES.map((f) => ({ value: f.value, label: t(f.label) }))}
      />

      <Select
        size="small"
        className="template-editor-toolbar__size-select"
        aria-label={t('catalog.template.fontSize')}
        prefix={<FontSizeOutlined />}
        value={fontSize}
        onChange={handleFontSizeChange}
        options={FONT_SIZES.map((size) => ({ value: size, label: size.replace('px', '') }))}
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
      <ToolbarButton tooltip={t('catalog.template.strikethrough')} active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
        <StrikethroughOutlined />
      </ToolbarButton>
      <ToolbarButton tooltip={t('catalog.template.blockquote')} active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
        <span className="template-editor-toolbar__quote-glyph">&rdquo;</span>
      </ToolbarButton>

      <div className="template-editor-toolbar__divider" />

      <ColorPicker
        value={textColor}
        allowClear
        presets={COLOR_PRESETS}
        onChange={(_, css) => editor.chain().focus().setColor(css).run()}
        onClear={() => editor.chain().focus().unsetColor().run()}
      >
        <span>
          <ToolbarButton tooltip={t('catalog.template.textColor')} active={Boolean(textColor)}>
            <FontColorsOutlined style={textColor ? { color: textColor } : undefined} />
          </ToolbarButton>
        </span>
      </ColorPicker>
      <ColorPicker
        value={highlightColor}
        allowClear
        presets={COLOR_PRESETS}
        onChange={(_, css) => editor.chain().focus().setHighlight({ color: css }).run()}
        onClear={() => editor.chain().focus().unsetHighlight().run()}
      >
        <span>
          <ToolbarButton tooltip={t('catalog.template.highlight')} active={Boolean(highlightColor)}>
            <HighlightOutlined style={highlightColor ? { color: highlightColor } : undefined} />
          </ToolbarButton>
        </span>
      </ColorPicker>
      <ToolbarButton tooltip={t('catalog.template.clearFormatting')} onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
        <ClearOutlined />
      </ToolbarButton>

      <div className="template-editor-toolbar__divider" />

      <ToolbarButton tooltip={t('catalog.template.bulletList')} active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        <UnorderedListOutlined />
      </ToolbarButton>
      <ToolbarButton tooltip={t('catalog.template.orderedList')} active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        <OrderedListOutlined />
      </ToolbarButton>
      <ToolbarButton
        tooltip={t('catalog.template.outdent')}
        disabled={!editor.can().liftListItem('listItem')}
        onClick={() => editor.chain().focus().liftListItem('listItem').run()}
      >
        <span className="template-editor-toolbar__indent-glyph">&larr;</span>
      </ToolbarButton>
      <ToolbarButton
        tooltip={t('catalog.template.indent')}
        disabled={!editor.can().sinkListItem('listItem')}
        onClick={() => editor.chain().focus().sinkListItem('listItem').run()}
      >
        <span className="template-editor-toolbar__indent-glyph">&rarr;</span>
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

      <div className="template-editor-toolbar__divider" />

      <ToolbarButton tooltip={t('catalog.template.horizontalRule')} onClick={() => editor.chain().focus().setHorizontalRule().run()}>
        <MinusOutlined />
      </ToolbarButton>

      <TableSizePicker onSelect={(rows, cols) => editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run()}>
        <span>
          <ToolbarButton tooltip={t('catalog.template.insertTable')}>
            <TableOutlined />
          </ToolbarButton>
        </span>
      </TableSizePicker>

      <ToolbarButton tooltip={t('catalog.template.insertImage')} disabled={uploading} onClick={() => fileInputRef.current?.click()}>
        {uploading ? <LoadingOutlined /> : <PictureOutlined />}
      </ToolbarButton>
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_TYPES}
        onChange={handleFileSelected}
        style={{ display: 'none' }}
      />

      <div className="template-editor-toolbar__divider" />

      <ToolbarButton tooltip={t('catalog.template.insertVariable')} onClick={onInsertVariable}>
        <TagOutlined />
      </ToolbarButton>

      {ctxHolder}
    </div>
  );
}
