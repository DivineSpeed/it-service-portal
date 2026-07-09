/**
 * template.js — walk/merge TipTap JSON request-type templates (frontend).
 * Mirrors apps/backend/src/lib/tiptap-template.js's extractVariables /
 * mergeFormDataIntoDoc — plain tree walks, no TipTap/ProseMirror runtime.
 */

/** Minimal valid doc — used as a fallback when there's truly nothing to show. */
export const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };

/**
 * Starting point for a brand-new request type — a small letterhead (org name
 * + subsidiary line) so admins don't start from a blank page. Fully editable/
 * removable afterward; not linked back to this constant once inserted (each
 * type's formTemplate is independent — matches how branding already works
 * per-type, just pre-filled instead of typed from scratch).
 */
export const ROOT_TEMPLATE_DOC = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1, textAlign: 'center' },
      content: [{ type: 'text', text: 'DICK Group' }],
    },
    {
      type: 'paragraph',
      attrs: { textAlign: 'center' },
      content: [{ type: 'text', text: 'Filiale de Poulina Group Holding' }],
    },
    { type: 'horizontalRule' },
    { type: 'paragraph' },
  ],
};

function walk(node, visit) {
  if (!node || typeof node !== 'object') return;
  visit(node);
  for (const child of node.content ?? []) walk(child, visit);
}

/** @returns {Array<{name:string,label:string,type:string,required?:boolean,options?:Array,owner:string,prefill?:string}>} */
export function extractVariables(doc) {
  const variables = [];
  walk(doc, (node) => {
    if (node.type === 'variable') variables.push(node.attrs ?? {});
  });
  return variables;
}

/**
 * Format a variable's current value for plain-text display (read-only
 * lists, admin drawer). Returns `null` when empty — callers decide the
 * empty-state copy. `signature` values are intentionally not formatted here
 * (callers should render the image themselves).
 */
export function formatVariableValue(variable, value) {
  if (value === undefined || value === null || value === '') return null;
  if (variable.type === 'checkbox') return value ? '✓' : '—';
  if (variable.type === 'dropdown') {
    return variable.options?.find((o) => o.value === value)?.label ?? String(value);
  }
  return String(value);
}

/**
 * Clone `doc`, injecting each variable node's current formData value into
 * `attrs.value` — used to render a filled preview without mutating the
 * original template or snapshot.
 */
export function mergeFormDataIntoDoc(doc, formData = {}) {
  function clone(node) {
    if (!node || typeof node !== 'object') return node;
    const next = { ...node };
    if (node.type === 'variable') {
      next.attrs = { ...node.attrs, value: formData?.[node.attrs?.name] ?? null };
    }
    if (Array.isArray(node.content)) {
      next.content = node.content.map(clone);
    }
    return next;
  }
  return clone(doc);
}
