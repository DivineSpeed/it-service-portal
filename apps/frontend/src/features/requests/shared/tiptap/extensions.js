/**
 * extensions.js — the "variable" TipTap node used to render request-type
 * templates read-only (live preview + eventually PDF). Only `renderHTML()`
 * is defined here (used by `@tiptap/html`'s `generateHTML`); the editable
 * NodeView (admin Template Creator) is added in Phase 6F.
 */

import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';

function formatOptionLabel(options, value) {
  return options?.find((o) => o.value === value)?.label ?? value;
}

function variableContent(attrs) {
  const { type, value, label, options } = attrs;
  const isEmpty = value === null || value === undefined || value === '';

  if (type === 'signature') {
    return isEmpty ? [`[${label}]`] : [['img', { src: value, class: 'variable-node__signature' }]];
  }
  if (type === 'checkbox') {
    return [value === true ? '☑' : '☐'];
  }
  if (isEmpty) {
    return [`[${label}]`];
  }
  if (type === 'dropdown') {
    return [String(formatOptionLabel(options, value))];
  }
  return [String(value)];
}

export const Variable = Node.create({
  name:   'variable',
  group:  'inline',
  inline: true,
  atom:   true,

  addAttributes() {
    return {
      name:     { default: null },
      label:    { default: null },
      type:     { default: 'text' },
      required: { default: false },
      options:  { default: null },
      owner:    { default: 'REQUESTER' },
      prefill:  { default: null },
      value:    { default: null },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-variable]' }];
  },

  renderHTML({ node }) {
    return [
      'span',
      mergeAttributes({ 'data-variable': node.attrs.name, class: 'variable-node' }),
      ...variableContent(node.attrs),
    ];
  },
});

export const templateExtensions = [
  StarterKit,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  Variable,
];
