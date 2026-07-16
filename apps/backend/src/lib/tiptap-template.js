/**
 * tiptap-template.js — walk/validate/merge TipTap JSON request-type templates.
 *
 * Templates are plain TipTap/ProseMirror JSON documents with embedded
 * "variable" nodes (see VARIABLE_TYPES in constants.js). Extraction,
 * validation, and merging are plain tree walks — no TipTap/ProseMirror
 * runtime is needed here (that only matters for HTML rendering, added in
 * Phase 6E's PDF pipeline).
 */

import { createError } from './errors.js';
import { CHAIN_STEP_SEQUENCES } from './approval-chain.js';
import { FIELD_OWNERS, VARIABLE_TYPES, REQUEST_STATUS, APPROVAL_STEP_STATUS } from './constants.js';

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

function isEmpty(value, type) {
  if (value === undefined || value === null) return true;
  if (type === VARIABLE_TYPES.CHECKBOX) return value !== true;
  if (typeof value === 'string') return value.trim() === '';
  return false;
}

/**
 * Shape/attrs validation for an admin-authored template doc.
 * @param {object} doc — TipTap JSON document
 * @param {{ approvalChainPreset?: string }} [options] — when given, checks that
 *   every non-REQUESTER owner corresponds to a step actually present in that chain
 */
// Sentinel field for doc-level (not field-level) issues — same "machine-
// readable, frontend translates it" convention as stats.service.js's
// '__OTHER__'. These three are the only checks that fail before any
// individual variable can be inspected, so there's no real field to blame.
const DOCUMENT_FIELD = '__document__';

export function validateTemplateDoc(doc, { approvalChainPreset } = {}) {
  if (!doc || doc.type !== 'doc' || !Array.isArray(doc.content)) {
    const err = createError(400, 'Template validation failed');
    err.fields = [{ field: DOCUMENT_FIELD, code: 'INVALID_DOCUMENT' }];
    throw err;
  }

  const variables = extractVariables(doc);
  if (variables.length === 0) {
    const err = createError(400, 'Template validation failed');
    err.fields = [{ field: DOCUMENT_FIELD, code: 'NO_VARIABLES' }];
    throw err;
  }
  if (variables.length > 100) {
    const err = createError(400, 'Template validation failed');
    err.fields = [{ field: DOCUMENT_FIELD, code: 'TOO_MANY_VARIABLES' }];
    throw err;
  }

  const chainOwners = approvalChainPreset ? CHAIN_STEP_SEQUENCES[approvalChainPreset] ?? [] : null;
  const seenNames = new Set();
  const issues = [];

  for (const v of variables) {
    if (!v.name || typeof v.name !== 'string') {
      issues.push({ field: v.name ?? '(unnamed)', code: 'MISSING_NAME' });
      continue;
    }
    if (seenNames.has(v.name)) {
      issues.push({ field: v.name, code: 'DUPLICATE_NAME' });
    }
    seenNames.add(v.name);

    if (!Object.values(VARIABLE_TYPES).includes(v.type)) {
      issues.push({ field: v.name, code: 'UNKNOWN_TYPE' });
    }
    if (v.type === VARIABLE_TYPES.DROPDOWN && !v.options?.length) {
      issues.push({ field: v.name, code: 'DROPDOWN_NO_OPTIONS' });
    }
    if (v.type === VARIABLE_TYPES.SIGNATURE && v.owner === FIELD_OWNERS.REQUESTER) {
      issues.push({ field: v.name, code: 'REQUESTER_SIGNATURE_NOT_ALLOWED' });
    }

    if (!v.owner || !Object.values(FIELD_OWNERS).includes(v.owner)) {
      issues.push({ field: v.name, code: 'INVALID_OWNER' });
    } else if (chainOwners && v.owner !== FIELD_OWNERS.REQUESTER && !chainOwners.includes(v.owner)) {
      issues.push({ field: v.name, code: 'OWNER_NOT_IN_CHAIN' });
    }
  }

  if (issues.length > 0) {
    const err = createError(400, 'Template validation failed');
    err.fields = issues;
    throw err;
  }
}

/**
 * @param {object} doc — TipTap JSON document (live template or a request's frozen snapshot)
 * @param {Record<string, unknown>} formData
 * @param {{ partial?: boolean, ownerScope?: string|string[] }} [options] —
 *   `partial` allows missing non-required fields (drafts); `ownerScope`
 *   restricts *required-ness* checks to variables owned by that role, or any
 *   role in the array — fields owned by other roles aren't the current
 *   actor's to fill yet, but any value they do carry is still type-checked.
 *   An array lets a requester who self-matches an approval step (F12) also
 *   have that step's fields enforced as required at submission.
 */
export function validateFormData(doc, formData, { partial = false, ownerScope } = {}) {
  const variables = extractVariables(doc);
  const issues = [];
  const scopeList = Array.isArray(ownerScope) ? ownerScope : ownerScope ? [ownerScope] : null;

  for (const v of variables) {
    const value = formData?.[v.name];
    const requiredNow = v.required && !partial && (!scopeList || scopeList.includes(v.owner));

    if (requiredNow && isEmpty(value, v.type)) {
      issues.push({ field: v.name, message: `${v.label} is required` });
      continue;
    }

    if (value === undefined || value === null || value === '') continue;

    if (v.type === VARIABLE_TYPES.NUMBER && typeof value !== 'number' && Number.isNaN(Number(value))) {
      issues.push({ field: v.name, message: `${v.label} must be a number` });
    }

    if (v.type === VARIABLE_TYPES.CHECKBOX && typeof value !== 'boolean') {
      issues.push({ field: v.name, message: `${v.label} must be true or false` });
    }

    if (v.type === VARIABLE_TYPES.DROPDOWN && v.options?.length) {
      const allowed = v.options.map((o) => o.value);
      if (!allowed.includes(String(value))) {
        issues.push({ field: v.name, message: `${v.label} has an invalid option` });
      }
    }
  }

  if (issues.length > 0) {
    const err = createError(400, 'Form validation failed');
    err.fields = issues;
    throw err;
  }
}

// Mirrors the frontend twin (template.js) exactly — a request only gets a
// real "final" document once its outcome is decided.
const FINAL_STATUSES = [
  REQUEST_STATUS.APPROVED, REQUEST_STATUS.IN_PROGRESS, REQUEST_STATUS.COMPLETED, REQUEST_STATUS.REJECTED,
];

/**
 * Why a field is empty in a *final* document (see the frontend twin for the
 * full rationale): 'not_reached' when the owning step was REJECTED/SKIPPED
 * (the chain stopped before this section could ever be filled), 'optional'
 * when the owner had their chance and simply left it blank.
 */
function resolveEmptyFieldReason(variable, approvalSteps) {
  if (variable.owner === FIELD_OWNERS.REQUESTER) return 'optional';
  const step = approvalSteps?.find((s) => s.stepType === variable.owner);
  if (step?.status === APPROVAL_STEP_STATUS.REJECTED || step?.status === APPROVAL_STEP_STATUS.SKIPPED) {
    return 'not_reached';
  }
  return 'optional';
}

/**
 * Clone `doc`, injecting each variable node's current formData value into
 * `attrs.value` — used to render a filled preview / PDF without mutating
 * the original template or snapshot. Once the request is in a terminal
 * status, also injects `attrs.emptyReason` for any still-empty field so the
 * final document/PDF can render accurate "not provided" vs. "process never
 * reached this" wording instead of a bare `[Label]` placeholder.
 * @param {object} doc
 * @param {Record<string, unknown>} [formData]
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

/** Prefill sources computed server-side at submit time — never trusted from the client. */
const COMPUTED_PREFILLS = {
  submissionDate: () => new Date().toISOString().slice(0, 10),
};

/**
 * Overwrite any variable whose `prefill` is server-computed (e.g.
 * `submissionDate`) with its authoritative value, regardless of what the
 * client sent — so a multi-day draft still gets the real submission date.
 * @param {object} doc
 * @param {Record<string, unknown>} formData
 */
export function applyComputedFields(doc, formData = {}) {
  const next = { ...formData };
  for (const v of extractVariables(doc)) {
    const compute = COMPUTED_PREFILLS[v.prefill];
    if (compute) next[v.name] = compute();
  }
  return next;
}

/**
 * Filter an incoming formData patch down to only the keys the given user is
 * currently allowed to fill, based on each variable's `owner` attr.
 * @param {object} doc
 * @param {Record<string, unknown>} formData
 * @param {Record<string, string>} fieldOwners — from resolveFieldOwners() in approval-chain.js
 * @param {string} userId
 */
export function filterFormDataByOwner(doc, formData, fieldOwners, userId) {
  if (!formData) return {};
  const ownedNames = new Set(
    extractVariables(doc)
      .filter((v) => fieldOwners[v.owner] === userId)
      .map((v) => v.name),
  );
  return Object.fromEntries(
    Object.entries(formData).filter(([key]) => ownedNames.has(key)),
  );
}
