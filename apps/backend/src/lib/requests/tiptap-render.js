/**
 * tiptap-render.js — server-side, read-only HTML rendering of a request's
 * TipTap document, for Phase 6E's PDF pipeline.
 *
 * Mirrors apps/frontend/src/features/requests/shared/tiptap/extensions.js's
 * `templateExtensions` — same node/mark definitions, same `renderHTML()`
 * output — but with no NodeViews (`addNodeView()` is a `useEditor()`-only
 * concern, already confirmed to be a no-op for `generateHTML()`, so it's
 * simply omitted here rather than needing a real editor instance). Kept as
 * a duplicate rather than a shared package, same as `tiptap-template.js`'s
 * `mergeFormDataIntoDoc()` twin — no shared workspace package exists in this
 * repo, not worth creating one for this.
 */

import { generateHTML } from '@tiptap/html';
import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyleKit } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';

function formatOptionLabel(options, value) {
  return options?.find((o) => o.value === value)?.label ?? value;
}

// Mirrors the frontend twin exactly — hardcoded French, only used once
// mergeFormDataIntoDoc has actually set emptyReason (request in a terminal
// status); a still-in-progress document never reaches this pipeline anyway
// (PDFs only generate for PDF_ELIGIBLE_STATUSES).
function emptyFieldText(label, emptyReason) {
  if (emptyReason === 'not_reached') return '(Étape non atteinte)';
  if (emptyReason === 'optional') return '(Non renseigné)';
  return `[${label}]`;
}

function variableContent(attrs) {
  const { type, value, label, options, emptyReason } = attrs;
  const isEmpty = value === null || value === undefined || value === '';

  if (type === 'signature') {
    return isEmpty ? [emptyFieldText(label, emptyReason)] : [['img', { src: value, class: 'variable-node__signature' }]];
  }
  if (type === 'checkbox') {
    return [value === true ? '☑' : '☐'];
  }
  if (isEmpty) {
    return [emptyFieldText(label, emptyReason)];
  }
  if (type === 'dropdown') {
    return [String(formatOptionLabel(options, value))];
  }
  if (type === 'multiline') {
    return String(value).split('\n').flatMap((line, i) => (i === 0 ? [line] : [['br'], line]));
  }
  return [String(value)];
}

const Variable = Node.create({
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
      emptyReason: { default: null },
    };
  },

  renderHTML({ node }) {
    const { type, value } = node.attrs;
    const isEmpty = value === null || value === undefined || value === '';
    const classes = [
      'variable-node',
      `variable-node--${type}`,
      isEmpty && type !== 'checkbox' && 'variable-node--empty',
    ].filter(Boolean).join(' ');

    return [
      'span',
      mergeAttributes({ 'data-variable': node.attrs.name, class: classes }),
      ...variableContent(node.attrs),
    ];
  },
});

const DocumentImage = Image.extend({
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
});

const LayoutTable = Table.extend({
  addAttributes() {
    return {
      borderless: {
        default: false,
        renderHTML: (attributes) => (attributes.borderless ? { class: 'doc-table--borderless' } : {}),
      },
    };
  },
});

const templateExtensions = [
  StarterKit,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  TextStyleKit,
  Highlight.configure({ multicolor: true }),
  DocumentImage.configure({ allowBase64: true }),
  LayoutTable.configure({ resizable: true }),
  TableRow,
  TableHeader,
  TableCell,
  Variable,
];

/** @param {object} doc — a merged TipTap JSON doc (variable nodes already carry `value`) */
export function renderTemplateHtml(doc) {
  return generateHTML(doc, templateExtensions);
}
