/**
 * tiptap-template.js — walk/validate/merge TipTap JSON request-type templates.
 *
 * Templates are plain TipTap/ProseMirror JSON documents with embedded
 * "variable" nodes (see VARIABLE_TYPES in constants.js). Extraction,
 * validation, and merging are plain tree walks — no TipTap/ProseMirror
 * runtime is needed here (that only matters for HTML rendering, added in
 * Phase 6E's PDF pipeline).
 */

import { createError } from '../api/errors.js';
import { CHAIN_STEP_SEQUENCES } from './approval-chain.js';
import { FIELD_OWNERS, VARIABLE_TYPES, REQUEST_STATUS, APPROVAL_STEP_STATUS } from '../constants.js';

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

// DATE variable values are stored as plain `YYYY-MM-DD` strings (matching
// COMPUTED_PREFILLS.submissionDate below) — comparisons are always string
// comparisons, never Date parsing, so they stay timezone-safe.
const DATE_STRING_FORMAT = /^\d{4}-\d{2}-\d{2}$/;
const todayDateString = () => new Date().toISOString().slice(0, 10);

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
  // Lets a variable's `compareField` be resolved against any other variable
  // in the doc regardless of document order (a DATE field can legally
  // reference one that appears later in the template).
  const variablesByName = new Map(variables.filter((v) => v.name).map((v) => [v.name, v]));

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

    if (v.type === VARIABLE_TYPES.NUMBER) {
      // Number(x) on a non-numeric x is NaN, and every NaN comparison is
      // false — a garbage min/max (e.g. a raw API call sending a string)
      // would otherwise silently pass here and then silently never trigger
      // at submission time either, instead of being rejected outright.
      const badMin = v.min != null && !Number.isFinite(Number(v.min));
      const badMax = v.max != null && !Number.isFinite(Number(v.max));
      if (badMin || badMax) {
        issues.push({ field: v.name, code: 'INVALID_NUMBER_BOUNDS' });
      } else if (v.min != null && v.max != null && Number(v.min) > Number(v.max)) {
        issues.push({ field: v.name, code: 'MIN_GREATER_THAN_MAX' });
      }
    }
    if (
      (v.type === VARIABLE_TYPES.TEXT || v.type === VARIABLE_TYPES.MULTILINE) &&
      v.maxLength != null && (!Number.isFinite(Number(v.maxLength)) || Number(v.maxLength) <= 0)
    ) {
      issues.push({ field: v.name, code: 'INVALID_MAX_LENGTH' });
    }
    if (v.type === VARIABLE_TYPES.DATE && v.compareField) {
      if (v.compareField === v.name) {
        issues.push({ field: v.name, code: 'COMPARE_FIELD_SELF_REFERENCE' });
      } else {
        const target = variablesByName.get(v.compareField);
        if (!target) {
          issues.push({ field: v.name, code: 'COMPARE_FIELD_NOT_FOUND' });
        } else if (target.type !== VARIABLE_TYPES.DATE) {
          issues.push({ field: v.name, code: 'COMPARE_FIELD_NOT_DATE' });
        }
      }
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
 *   have that step's fields enforced as required at submission. `ownerScope`
 *   also gates DATE's `disallowPast` specifically (not the other checks) —
 *   see the inline comment at that check for why.
 */
export function validateFormData(doc, formData, { partial = false, ownerScope } = {}) {
  const variables = extractVariables(doc);
  const issues = [];
  const scopeList = Array.isArray(ownerScope) ? ownerScope : ownerScope ? [ownerScope] : null;

  for (const v of variables) {
    const value = formData?.[v.name];
    const editableNow = !scopeList || scopeList.includes(v.owner);
    const requiredNow = v.required && !partial && editableNow;

    if (requiredNow && isEmpty(value, v.type)) {
      issues.push({ field: v.name, message: `${v.label} is required` });
      continue;
    }

    if (value === undefined || value === null || value === '') continue;

    if (v.type === VARIABLE_TYPES.NUMBER) {
      const numValue = typeof value === 'number' ? value : Number(value);
      if (Number.isNaN(numValue)) {
        issues.push({ field: v.name, message: `${v.label} must be a number` });
      } else {
        if (v.min != null && numValue < Number(v.min)) {
          issues.push({ field: v.name, message: `${v.label} must be at least ${v.min}` });
        }
        if (v.max != null && numValue > Number(v.max)) {
          issues.push({ field: v.name, message: `${v.label} must be at most ${v.max}` });
        }
      }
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

    if ((v.type === VARIABLE_TYPES.TEXT || v.type === VARIABLE_TYPES.MULTILINE) && v.maxLength != null) {
      if (typeof value === 'string' && value.length > Number(v.maxLength)) {
        issues.push({ field: v.name, message: `${v.label} must be at most ${v.maxLength} characters` });
      }
    }

    if (v.type === VARIABLE_TYPES.DATE) {
      if (typeof value !== 'string' || !DATE_STRING_FORMAT.test(value) || Number.isNaN(Date.parse(value))) {
        issues.push({ field: v.name, message: `${v.label} must be a valid date` });
      } else {
        // disallowPast is time-relative — a value that was valid when its
        // owner set it can drift into the past purely because a *later*,
        // unrelated approval step took a while to get acted on. Only
        // enforce it against the actor who can actually fix a violation
        // (the field's own owner, acting in their own step) — never block
        // a different approver's unrelated decision over a field they
        // don't own and can't edit. compareField isn't gated the same way:
        // it's a static relationship between two already-committed values
        // that doesn't degrade with time, so it's safe (and useful, as
        // defense-in-depth) to keep re-checking for every actor.
        if (v.disallowPast && editableNow && value < todayDateString()) {
          issues.push({ field: v.name, message: `${v.label} cannot be in the past` });
        }
        if (v.compareField) {
          const compareValue = formData?.[v.compareField];
          if (typeof compareValue === 'string' && DATE_STRING_FORMAT.test(compareValue) && value < compareValue) {
            issues.push({ field: v.name, message: `${v.label} must be on or after ${v.compareField}` });
          }
        }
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
  submissionDate: todayDateString,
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
