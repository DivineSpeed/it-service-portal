/**
 * template.js — walk/merge TipTap JSON request-type templates (frontend).
 * Mirrors apps/backend/src/lib/tiptap-template.js's extractVariables /
 * mergeFormDataIntoDoc — plain tree walks, no TipTap/ProseMirror runtime.
 */

/** Minimal valid doc — used as a fallback when there's truly nothing to show. */
export const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };

// Served through the authenticated template-assets route, seeded into object
// storage at backend boot (apps/backend/src/modules/template-assets) — not a
// bundled frontend asset, so the default letterhead stays consistent with
// how every other image in the app is served.
const SYSTEM_LOGO_URL = '/api/v1/template-assets/system/dick.png';

function rightAlignedField({ label, name, type, prefill, required = false }) {
  return {
    type: 'paragraph',
    attrs: { textAlign: 'right' },
    content: [
      { type: 'text', text: `${label} : ` },
      {
        type: 'variable',
        attrs: {
          name, label, type, required, owner: 'REQUESTER', prefill, options: null, value: null,
        },
      },
    ],
  };
}

/**
 * Starting point for a brand-new request type — a small letterhead (logo +
 * org name/subsidiary on the left, date/filiale/site on the right,
 * auto-filled for the employee) so admins don't start from a blank page.
 * Fully editable/removable afterward; not linked back to this constant once
 * inserted (each type's formTemplate is independent — matches how branding
 * already works per-type, just pre-filled instead of typed from scratch).
 *
 * Uses a borderless 1-row table so the two sides sit on the same row — the
 * classic "invisible table" layout trick (see `doc-table--borderless` in
 * DocumentPreview.css) — since a document has no other primitive for true
 * side-by-side columns.
 */
export const ROOT_TEMPLATE_DOC = {
  type: 'doc',
  content: [
    {
      type: 'table',
      attrs: { borderless: true },
      content: [
        {
          type: 'tableRow',
          content: [
            {
              type: 'tableCell',
              content: [
                { type: 'image', attrs: { src: SYSTEM_LOGO_URL, alt: 'DICK Group', align: 'left', width: 72 } },
                {
                  type: 'heading',
                  attrs: { level: 1, textAlign: 'left' },
                  content: [{ type: 'text', text: 'DICK Group' }],
                },
                {
                  type: 'paragraph',
                  attrs: { textAlign: 'left' },
                  content: [{ type: 'text', text: 'Filiale de Poulina Group Holding' }],
                },
              ],
            },
            {
              type: 'tableCell',
              content: [
                rightAlignedField({
                  label: 'Date', name: 'date', type: 'date', prefill: 'submissionDate', required: true,
                }),
                rightAlignedField({
                  label: 'Filiale', name: 'subsidiary', type: 'text', prefill: 'subsidiary',
                }),
                rightAlignedField({
                  label: 'Site', name: 'site', type: 'text', prefill: 'site',
                }),
              ],
            },
          ],
        },
      ],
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

// Same set requests.service.js's PDF_ELIGIBLE_STATUSES uses — a request only
// gets a real "final" document once its outcome is decided.
const FINAL_STATUSES = ['APPROVED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED'];

/**
 * Why a field is empty in a *final* document — only meaningful once the
 * request has actually been decided (still-in-progress screens keep the
 * plain `[Label]` placeholder, unchanged):
 *  - 'not_reached': the field's owning step was REJECTED or SKIPPED — the
 *    chain stopped before this section could ever be filled (reject never
 *    collects formData, and a rejection SKIPs every later WAITING step).
 *  - 'optional': the owner had their chance (APPROVED, or REQUESTER — always
 *    enforced at submission) and simply left it blank.
 */
function resolveEmptyFieldReason(variable, approvalSteps) {
  if (variable.owner === 'REQUESTER') return 'optional';
  const step = approvalSteps?.find((s) => s.stepType === variable.owner);
  if (step?.status === 'REJECTED' || step?.status === 'SKIPPED') return 'not_reached';
  return 'optional';
}

/**
 * Clone `doc`, injecting each variable node's current formData value into
 * `attrs.value` — used to render a filled preview without mutating the
 * original template or snapshot. Once the request is in a terminal status,
 * also injects `attrs.emptyReason` for any still-empty field (see
 * resolveEmptyFieldReason) so the final document can render accurate "not
 * provided" vs. "process never reached this" wording instead of a bare
 * `[Label]` placeholder.
 * @param {{ approvalSteps?: Array, requestStatus?: string }} [context]
 */
export function mergeFormDataIntoDoc(doc, formData = {}, { approvalSteps, requestStatus } = {}) {
  const isFinal = FINAL_STATUSES.includes(requestStatus);

  function clone(node) {
    if (!node || typeof node !== 'object') return node;
    const next = { ...node };
    if (node.type === 'variable') {
      const value = formData?.[node.attrs?.name] ?? null;
      const isEmpty = value === null || value === undefined || value === '';
      next.attrs = {
        ...node.attrs,
        value,
        emptyReason: isFinal && isEmpty ? resolveEmptyFieldReason(node.attrs, approvalSteps) : null,
      };
    }
    if (Array.isArray(node.content)) {
      next.content = node.content.map(clone);
    }
    return next;
  }
  return clone(doc);
}
