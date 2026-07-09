/**
 * approval-chain.js — resolve approvers and build ordered approval steps.
 *
 * Special approvers are looked up by canonical jobTitle (APPROVAL_TITLES).
 * Line manager is always requester.managerId.
 */

import prisma from './prisma.js';
import { createError } from './errors.js';
import { ERROR_CODES } from './error-codes.js';
import {
  APPROVAL_TITLES,
  APPROVAL_STEP_TYPES,
  APPROVAL_CHAIN_PRESETS,
  FIELD_OWNERS,
} from './constants.js';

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
 * Throws if the user cannot submit requests (missing line manager).
 * @param {{ managerId?: string|null }} user
 */
export function assertCanSubmitRequests(user) {
  if (!user?.managerId) {
    throw createError(
      400,
      'A line manager must be assigned before you can submit requests',
      ERROR_CODES.NO_MANAGER_ASSIGNED,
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
 * First step is PENDING; subsequent steps are WAITING.
 *
 * @param {string} preset — ApprovalChainPreset value
 * @param {{ id: string, managerId?: string|null }} requester
 * @returns {Promise<Array<{ order: number, stepType: string, approverId: string, status: string }>>}
 */
export async function buildApprovalSteps(preset, requester) {
  const sequence = CHAIN_STEP_SEQUENCES[preset] ?? [];

  const steps = [];
  for (let i = 0; i < sequence.length; i++) {
    const stepType   = sequence[i];
    const approverId = await resolveApproverId(stepType, requester);
    steps.push({
      order:      i + 1,
      stepType,
      approverId,
      status:     i === 0 ? 'PENDING' : 'WAITING',
    });
  }

  return steps;
}

/**
 * Resolve which concrete user currently holds each field-owner role for a
 * specific request — reuses the approval steps already built for that
 * request, no new approver-resolution logic. Used to gate who may fill a
 * template's Variable nodes (see FIELD_OWNERS / lib/tiptap-template.js).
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
