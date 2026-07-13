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
import { FIELD_OWNERS, VARIABLE_TYPES } from './constants.js';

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
export function validateTemplateDoc(doc, { approvalChainPreset } = {}) {
  if (!doc || doc.type !== 'doc' || !Array.isArray(doc.content)) {
    throw createError(400, 'Template must be a valid TipTap document');
  }

  const variables = extractVariables(doc);
  if (variables.length === 0) {
    throw createError(400, 'Template must contain at least one variable field');
  }
  if (variables.length > 100) {
    throw createError(400, 'Template has too many variable fields (max 100)');
  }

  const chainOwners = approvalChainPreset ? CHAIN_STEP_SEQUENCES[approvalChainPreset] ?? [] : null;
  const seenNames = new Set();
  const issues = [];

  for (const v of variables) {
    if (!v.name || typeof v.name !== 'string') {
      issues.push({ field: v.name ?? '(unnamed)', message: 'Variable is missing a name' });
      continue;
    }
    if (seenNames.has(v.name)) {
      issues.push({ field: v.name, message: `Duplicate variable name "${v.name}"` });
    }
    seenNames.add(v.name);

    if (!Object.values(VARIABLE_TYPES).includes(v.type)) {
      issues.push({ field: v.name, message: `Unknown variable type "${v.type}"` });
    }
    if (v.type === VARIABLE_TYPES.DROPDOWN && !v.options?.length) {
      issues.push({ field: v.name, message: `Dropdown "${v.name}" requires at least one option` });
    }
    if (v.type === VARIABLE_TYPES.SIGNATURE && v.owner === FIELD_OWNERS.REQUESTER) {
      issues.push({
        field: v.name,
        message: `Variable "${v.name}": the requester's signature is now captured automatically — remove this field instead of authoring it manually`,
      });
    }

    if (!v.owner || !Object.values(FIELD_OWNERS).includes(v.owner)) {
      issues.push({ field: v.name, message: `Variable "${v.name}" has an invalid owner` });
    } else if (chainOwners && v.owner !== FIELD_OWNERS.REQUESTER && !chainOwners.includes(v.owner)) {
      issues.push({
        field: v.name,
        message: `Variable "${v.name}" is owned by ${v.owner}, which has no step in the ${approvalChainPreset} chain`,
      });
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
 * @param {{ partial?: boolean, ownerScope?: string }} [options] — `partial`
 *   allows missing non-required fields (drafts); `ownerScope` restricts
 *   *required-ness* checks to variables owned by that role (fields owned by
 *   other roles aren't the current actor's to fill yet, but any value they
 *   do carry is still type-checked)
 */
export function validateFormData(doc, formData, { partial = false, ownerScope } = {}) {
  const variables = extractVariables(doc);
  const issues = [];

  for (const v of variables) {
    const value = formData?.[v.name];
    const requiredNow = v.required && !partial && (!ownerScope || v.owner === ownerScope);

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

/**
 * Clone `doc`, injecting each variable node's current formData value into
 * `attrs.value` — used to render a filled preview / PDF without mutating
 * the original template or snapshot.
 * @param {object} doc
 * @param {Record<string, unknown>} [formData]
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
