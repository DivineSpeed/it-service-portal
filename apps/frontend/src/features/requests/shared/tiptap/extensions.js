/**
 * extensions.js — the "variable" TipTap node used to render request-type
 * templates both read-only (live preview, eventually PDF — via `renderHTML()`
 * and `@tiptap/html`'s `generateHTML`, which never touches `addNodeView()`)
 * and interactively in the admin Template Creator (via `addNodeView()` /
 * `ReactNodeViewRenderer`, only invoked by a real `useEditor()` instance).
 */

import { Node, Extension, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyleKit } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { DocumentImage } from './ImageExtension';
import VariableNodeView from './VariableNodeView';

function formatOptionLabel(options, value) {
  return options?.find((o) => o.value === value)?.label ?? value;
}

// Hardcoded French, like every other bit of document content (field labels,
// static paragraphs) — the archived document doesn't follow the viewer's own
// UI language toggle. Only used once the request has actually been decided
// (mergeFormDataIntoDoc only sets emptyReason then); a still-in-progress
// document keeps the plain `[Label]` placeholder.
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
    // Plain text nodes collapse newlines per normal HTML whitespace rules —
    // render explicit <br> nodes so line breaks the user actually typed survive.
    return String(value).split('\n').flatMap((line, i) => (i === 0 ? [line] : [['br'], line]));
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
      // Per-type constraints, all optional/backward-compatible: TEXT/MULTILINE's
      // maxLength, NUMBER's min/max, DATE's disallowPast + compareField (the
      // name of another DATE variable this one must be on/after).
      maxLength:     { default: null },
      min:           { default: null },
      max:           { default: null },
      disallowPast:  { default: false },
      compareField:  { default: null },
      // Runtime-only rendering hint, injected by mergeFormDataIntoDoc() —
      // never authored, never edited via the config modal.
      emptyReason: { default: null },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-variable]' }];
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

  addNodeView() {
    return ReactNodeViewRenderer(VariableNodeView);
  },
});

// Adds a `borderless` attribute (renders as a class, doesn't touch anything
// else about how the base Table node renders) — used for layout tables, like
// the default letterhead's logo/title-vs-date/filiale/site columns, where a
// visible grid would look wrong. The classic "invisible table" trick.
const LayoutTable = Table.extend({
  // The base Table node defines no addAttributes() of its own (no `this.parent()`
  // to call here, unlike Image/etc. — confirmed by reading the installed source),
  // so this adds `borderless` as the node's only extra attribute.
  addAttributes() {
    return {
      borderless: {
        default: false,
        renderHTML: (attributes) => (attributes.borderless ? { class: 'doc-table--borderless' } : {}),
        parseHTML: (element) => element.classList.contains('doc-table--borderless'),
      },
    };
  },
});

// Explicit Tab/Shift-Tab list indent — StarterKit's bundled ListItem is
// supposed to bind these itself, but something in this extension mix was
// swallowing the key before it got there, so it's rebound here directly
// with high priority to guarantee it always wins.
const ListIndentKeymap = Extension.create({
  name: 'listIndentKeymap',
  priority: 1000,
  addKeyboardShortcuts() {
    return {
      Tab: () => this.editor.commands.sinkListItem('listItem'),
      'Shift-Tab': () => this.editor.commands.liftListItem('listItem'),
    };
  },
});

export const templateExtensions = [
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
  ListIndentKeymap,
];
