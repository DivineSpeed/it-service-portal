/**
 * approval-chain.js — resolve approvers and build ordered approval steps.
 *
 * Special approvers are looked up by canonical jobTitle (APPROVAL_TITLES).
 * Line manager is always requester.managerId.
 */

import prisma from '../storage/prisma.js';
import { createError } from '../api/errors.js';
import { ERROR_CODES } from '../api/error-codes.js';
import {
  APPROVAL_TITLES,
  APPROVAL_STEP_TYPES,
  APPROVAL_STEP_STATUS,
  APPROVAL_CHAIN_PRESETS,
  FIELD_OWNERS,
} from '../constants.js';

// ─── Two distinct auto-approve behaviors — do not merge these ────────────────
//
// 1. "No line manager" exemption (isExemptFromLineManager): only GD and Head
//    of IT - PGH have no manager by design, and only these two are exempted
//    from the LINE_MANAGER step's usual NO_MANAGER_ASSIGNED block. Deliberately
//    NOT a generic "no manager" rule — title-gated, on purpose.
// 2. "Self-approval" (checked inline in buildApprovalSteps, no title gate):
//    whenever ANY step's resolved approver turns out to be the requester
//    themselves, that step auto-approves — nobody should have to click
//    "approve" on their own decision. This can only happen when the
//    requester genuinely holds that step's approval title (that's the only
//    way `findActiveUserByJobTitle` could resolve to their own id), so no
//    extra whitelist is needed — it already covers Head of IT - Dick hitting
//    his own INFO_RESP_DICK step, not just GD/Head of IT - PGH.

function isExemptFromLineManager(jobTitle) {
  return jobTitle === APPROVAL_TITLES.GENERAL_DIRECTOR || jobTitle === APPROVAL_TITLES.INFO_RESP_PGH;
}

/** Ordered step types per chain preset */
export const CHAIN_STEP_SEQUENCES = Object.freeze({
  [APPROVAL_CHAIN_PRESETS.NONE]:     [],
  [APPROVAL_CHAIN_PRESETS.STANDARD]: [
    APPROVAL_STEP_TYPES.LINE_MANAGER,
    APPROVAL_STEP_TYPES.GENERAL_DIRECTOR,
  ],
  [APPROVAL_CHAIN_PRESETS.EXTENDED]: [
    APPROVAL_STEP_TYPES.LINE_MANAGER,
    APPROVAL_STEP_TYPES.GENERAL_DIRECTOR,
    APPROVAL_STEP_TYPES.INFO_RESP_DICK,
    APPROVAL_STEP_TYPES.INFO_RESP_PGH,
  ],
  [APPROVAL_CHAIN_PRESETS.STANDARD_WITH_IT]: [
    APPROVAL_STEP_TYPES.LINE_MANAGER,
    APPROVAL_STEP_TYPES.GENERAL_DIRECTOR,
    APPROVAL_STEP_TYPES.INFO_RESP_DICK,
  ],
  [APPROVAL_CHAIN_PRESETS.EXECUTIVE_ONLY]: [
    APPROVAL_STEP_TYPES.GENERAL_DIRECTOR,
  ],
});

const TITLE_BY_STEP_TYPE = Object.freeze({
  [APPROVAL_STEP_TYPES.GENERAL_DIRECTOR]: APPROVAL_TITLES.GENERAL_DIRECTOR,
  [APPROVAL_STEP_TYPES.INFO_RESP_DICK]:   APPROVAL_TITLES.INFO_RESP_DICK,
  [APPROVAL_STEP_TYPES.INFO_RESP_PGH]:    APPROVAL_TITLES.INFO_RESP_PGH,
});

/**
 * @param {string} title — exact AD jobTitle
 */
export async function findActiveUserByJobTitle(title) {
  return prisma.user.findFirst({
    where:  { jobTitle: title, deletedAt: null, isActive: true },
    select: { id: true, fullName: true, jobTitle: true },
  });
}

/**
 * Throws if the user cannot submit requests — either no line manager is
 * assigned, or one is assigned but their account is currently deactivated.
 * Deactivating a manager deliberately does NOT clear managerId (deactivation
 * is often temporary), so this is a distinct check from the missing-manager
 * case, with its own error code so the employee gets an accurate reason
 * (chase IT, not themselves) rather than the misleading "no manager" text.
 * @param {{ managerId?: string|null, manager?: { isActive?: boolean } | null }} user
 */
export function assertCanSubmitRequests(user) {
  if (!user?.managerId && !isExemptFromLineManager(user?.jobTitle)) {
    throw createError(
      400,
      'A line manager must be assigned before you can submit requests',
      ERROR_CODES.NO_MANAGER_ASSIGNED,
    );
  }
  if (user?.managerId && user?.manager?.isActive === false) {
    throw createError(
      400,
      "Your manager's account is currently inactive",
      ERROR_CODES.MANAGER_INACTIVE,
    );
  }
}

/**
 * Resolve the approver user id for a single step type.
 * @param {string} stepType
 * @param {{ id: string, managerId?: string|null }} requester
 * @returns {Promise<string>}
 */
export async function resolveApproverId(stepType, requester) {
  if (stepType === APPROVAL_STEP_TYPES.LINE_MANAGER) {
    if (!requester.managerId) {
      // GD / Head of IT - PGH have no manager by design — stand in as their
      // own "approver" here so buildApprovalSteps() can auto-approve the step.
      if (isExemptFromLineManager(requester.jobTitle)) {
        return requester.id;
      }
      throw createError(
        400,
        'A line manager must be assigned before submitting this request',
        ERROR_CODES.NO_MANAGER_ASSIGNED,
      );
    }
    return requester.managerId;
  }

  const title = TITLE_BY_STEP_TYPE[stepType];
  if (!title) {
    throw createError(500, `Unknown approval step type: ${stepType}`);
  }

  const approver = await findActiveUserByJobTitle(title);
  if (!approver) {
    throw createError(
      400,
      `Approver not configured for title: ${title}`,
      ERROR_CODES.APPROVER_NOT_CONFIGURED,
    );
  }

  return approver.id;
}

/**
 * Build approval step payloads for a new request (not yet persisted).
 * The first step that isn't auto-approved is PENDING; every one after it is
 * WAITING. A step auto-approves whenever its resolved approver turns out to
 * be the requester themselves — no title whitelist here (see the "two
 * distinct behaviors" note above `isExemptFromLineManager`): this covers both
 * the LINE_MANAGER stand-in case for GD/Head of IT - PGH (from
 * `resolveApproverId`) and any titled step whose real titleholder is the one
 * submitting (e.g. GD's own GENERAL_DIRECTOR step, or Head of IT - Dick's own
 * INFO_RESP_DICK step). Auto-approved steps still carry a real
 * `signatureImage` — callers (`requests.service.js`) patch it in from the
 * requester's own signature snapshot right after calling this, since that's
 * already computed there for `employeeSignatureImage` and reusing it avoids a
 * second snapshot copy.
 *
 * @param {string} preset — ApprovalChainPreset value
 * @param {{ id: string, managerId?: string|null, jobTitle?: string|null }} requester
 * @param {Date} [now] — shared submission timestamp, so an auto-approved
 *   step's decidedAt never sorts earlier than the request's own submittedAt
 *   (both callers mint one `now` and reuse it for everything). Defaults to a
 *   fresh Date if omitted, e.g. from a test calling this in isolation.
 * @returns {Promise<Array<{ order: number, stepType: string, approverId: string, status: string, decidedAt?: Date, comment?: string }>>}
 */
export async function buildApprovalSteps(preset, requester, now = new Date()) {
  const sequence = CHAIN_STEP_SEQUENCES[preset] ?? [];

  const steps = [];
  let pendingAssigned = false;

  for (let i = 0; i < sequence.length; i++) {
    const stepType   = sequence[i];
    const approverId = await resolveApproverId(stepType, requester);

    if (approverId === requester.id) {
      const comment = stepType === APPROVAL_STEP_TYPES.LINE_MANAGER
        ? "Auto-approuvé — le demandeur n'a pas de responsable hiérarchique."
        : 'Auto-approuvé — le demandeur est lui-même titulaire de ce rôle d’approbation.';
      steps.push({
        order: i + 1, stepType, approverId,
        status:    APPROVAL_STEP_STATUS.APPROVED,
        decidedAt: now,
        comment,
      });
    } else {
      steps.push({
        order: i + 1, stepType, approverId,
        status: pendingAssigned ? APPROVAL_STEP_STATUS.WAITING : APPROVAL_STEP_STATUS.PENDING,
      });
      pendingAssigned = true;
    }
  }

  return steps;
}

/**
 * Which non-REQUESTER owner roles would resolve to the given user themselves
 * if they submitted a request of this chain preset right now (F12) — used to
 * let a requester who also happens to hold one of these approval titles fill
 * that step's owned fields as part of their own submit-time form, instead of
 * that data being silently skipped when the step auto-approves. Resolution
 * failures (e.g. no line manager, no titleholder configured yet) just mean
 * "not a match" here — the real submit-time error for those cases is thrown
 * elsewhere, this is only ever an informational hint for the fill form.
 * @param {string} preset
 * @param {{ id: string, managerId?: string|null, jobTitle?: string|null }} requester
 * @returns {Promise<string[]>}
 */
export async function resolveSelfMatchedOwners(preset, requester) {
  const sequence = CHAIN_STEP_SEQUENCES[preset] ?? [];
  const matched = [];

  for (const stepType of sequence) {
    try {
      const approverId = await resolveApproverId(stepType, requester);
      if (approverId === requester.id) matched.push(stepType);
    } catch {
      // Not resolvable right now (no manager assigned, no titleholder, etc.)
      // — not this requester's own step either way, nothing to flag.
    }
  }

  return matched;
}

/**
 * Resolve which concrete user currently holds each field-owner role for a
 * specific request — reuses the approval steps already built for that
 * request, no new approver-resolution logic. Used to gate who may fill a
 * template's Variable nodes (see FIELD_OWNERS / lib/requests/tiptap-template.js).
 *
 * @param {{ requesterId: string, approvalSteps?: Array<{ stepType: string, approverId?: string, approver?: { id: string } }> }} request
 * @returns {Record<string, string>} owner role -> user id
 */
export function resolveFieldOwners(request) {
  const owners = { [FIELD_OWNERS.REQUESTER]: request.requesterId };
  for (const step of request.approvalSteps ?? []) {
    owners[step.stepType] = step.approver?.id ?? step.approverId;
  }
  return owners;
}
