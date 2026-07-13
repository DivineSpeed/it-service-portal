/**
 * ImageNodeView — interactive image block for the admin TemplateEditor.
 * Replaces @tiptap/extension-image's built-in corner-resize view: adds a
 * floating alignment toolbar (left/center/right/full-width, so an image no
 * longer has to take the entire row — left/right float and let paragraph
 * text wrap beside it) and a delete button, plus a single drag handle for
 * aspect-ratio-preserving resize. Read-only rendering (DocumentPreview) uses
 * the extension's plain `renderHTML()` instead — same `doc-image*` classes,
 * see DocumentPreview.css.
 */

import { useCallback, useRef, useState } from 'react';
import { NodeViewWrapper } from '@tiptap/react';
import { useTranslation } from 'react-i18next';
import {
  AlignLeftOutlined,
  AlignCenterOutlined,
  AlignRightOutlined,
  ColumnWidthOutlined,
  CloseOutlined,
} from '@ant-design/icons';
import './ImageNodeView.css';

const MIN_WIDTH = 60;
const ALIGN_OPTIONS = [
  { value: 'left', icon: AlignLeftOutlined },
  { value: 'center', icon: AlignCenterOutlined },
  { value: 'right', icon: AlignRightOutlined },
  { value: 'full', icon: ColumnWidthOutlined },
];

export default function ImageNodeView({ node, updateAttributes, deleteNode, selected }) {
  const { t } = useTranslation('requests');
  const imgRef = useRef(null);
  const [resizing, setResizing] = useState(false);
  const { src, alt, align = 'center', width } = node.attrs;

  const handleResizeStart = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    const img = imgRef.current;
    if (!img) return;

    const startX = e.clientX;
    const startWidth = img.getBoundingClientRect().width;
    const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : null;
    // A centered image's wrapper uses `margin: 0 auto` — growing it shifts
    // *both* edges symmetrically, so the right edge (where the handle sits)
    // only moves at half the rate of the raw resize delta. Left/right-aligned
    // images float instead (left edge fixed), so they already track 1:1.
    // Doubling the delta for center keeps the handle under the cursor either way.
    const growthMultiplier = align === 'center' ? 2 : 1;
    setResizing(true);

    function onMove(moveEvent) {
      const nextWidth = Math.max(MIN_WIDTH, Math.round(startWidth + (moveEvent.clientX - startX) * growthMultiplier));
      img.style.width = `${nextWidth}px`;
      if (ratio) img.style.height = `${Math.round(nextWidth / ratio)}px`;
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      setResizing(false);
      const finalWidth = Math.round(img.getBoundingClientRect().width);
      const finalHeight = ratio ? Math.round(finalWidth / ratio) : undefined;
      updateAttributes({ width: finalWidth, height: finalHeight });
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  }, [updateAttributes, align]);

  return (
    <NodeViewWrapper
      className={[
        'doc-image', `doc-image--${align}`, 'image-nodeview',
        (selected || resizing) && 'image-nodeview--selected',
      ].filter(Boolean).join(' ')}
    >
      {selected && (
        <span className="image-nodeview__toolbar" contentEditable={false}>
          {ALIGN_OPTIONS.map(({ value, icon: Icon }) => (
            <button
              key={value}
              type="button"
              className={align === value ? 'is-active' : ''}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => updateAttributes({ align: value })}
              title={t(`catalog.template.imageAlign.${value}`)}
            >
              <Icon />
            </button>
          ))}
          <button
            type="button"
            className="image-nodeview__delete"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => deleteNode()}
            title={t('catalog.template.deleteImage')}
          >
            <CloseOutlined />
          </button>
        </span>
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt ?? ''}
        // `full` alignment is always 100% width via CSS — an inline width
        // style here would silently win over that (a stored width from
        // before switching to `full` would otherwise stick around and break it).
        style={width && align !== 'full' ? { width: `${width}px` } : undefined}
        draggable={false}
      />
      {selected && align !== 'full' && (
        <span
          className="image-nodeview__handle"
          onMouseDown={handleResizeStart}
          title={t('catalog.template.resizeImage')}
        />
      )}
    </NodeViewWrapper>
  );
}
