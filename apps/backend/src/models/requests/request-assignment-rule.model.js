/**
 * RequestAssignmentRule Model — routing rules for auto-assignment.
 */

import prisma from '../../lib/storage/prisma.js';

export const requestAssignmentRuleSelect = {
  id:         true,
  subsidiary: true,
  site:       true,
  isActive:   true,
  createdAt:  true,
  updatedAt:  true,
  assignee:   { select: { id: true, fullName: true, email: true, role: true, jobTitle: true } },
};

export const RequestAssignmentRuleModel = {
  findMatch: ({ subsidiary, site }) =>
    prisma.requestAssignmentRule.findFirst({
      where:  { subsidiary, site, isActive: true },
      select: requestAssignmentRuleSelect,
    }),

  findMany: () =>
    prisma.requestAssignmentRule.findMany({
      select: requestAssignmentRuleSelect,
      orderBy: [{ subsidiary: 'asc' }, { site: 'asc' }],
    }),

  upsert: ({ subsidiary, site, assigneeUserId, isActive = true }) =>
    prisma.requestAssignmentRule.upsert({
      where: { subsidiary_site: { subsidiary, site } },
      update: { assigneeUserId, isActive },
      create: { subsidiary, site, assigneeUserId, isActive },
      select: requestAssignmentRuleSelect,
    }),

  update: (id, data) =>
    prisma.requestAssignmentRule.update({
      where:  { id },
      data,
      select: requestAssignmentRuleSelect,
    }),

  delete: (id) =>
    prisma.requestAssignmentRule.delete({
      where:  { id },
      select: requestAssignmentRuleSelect,
    }),

  /**
   * Drops every routing rule targeting this assignee — called from
   * changeUserRole (users.service.js) whenever IT_ADMINISTRATOR is removed
   * from someone's role, since they can no longer be a valid routing target.
   * @param {string} assigneeUserId
   */
  deleteByAssignee: (assigneeUserId) =>
    prisma.requestAssignmentRule.deleteMany({
      where: { assigneeUserId },
    }),
};

