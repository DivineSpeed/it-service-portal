/**
 * DocumentImage — extends `@tiptap/extension-image` with an `align`
 * attribute (left/center/right/full) and replaces the built-in corner-resize
 * NodeView with a custom one (ImageNodeView) that also exposes alignment and
 * delete controls. `align`/`width`/`height` render as a shared `doc-image`
 * class + inline width so read-only rendering (DocumentPreview, eventual
 * PDF) shows the same float/wrap layout as the editor — see
 * DocumentPreview.css's `.doc-image*` rules.
 */

import { mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import Image from '@tiptap/extension-image';
import ImageNodeView from './ImageNodeView';

export const DocumentImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent(),
      align: { default: 'center', rendered: false },
    };
  },

  renderHTML({ node, HTMLAttributes }) {
    const { align } = node.attrs;
    const classes = ['doc-image', `doc-image--${align || 'center'}`].join(' ');
    return ['img', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, { class: classes })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageNodeView);
  },
});
