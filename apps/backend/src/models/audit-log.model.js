/**
 * AuditLog Model — Prisma query helpers for reading the AuditLog table.
 *
 * Writes still go through the single path in lib/audit.js's writeAuditLog() —
 * this model is read-only, for surfaces that display audit history.
 */

import prisma from '../lib/storage/prisma.js';
import { toPrismaPage } from '../lib/pagination.js';

export const AuditLogModel = {
  /**
   * Paginated audit log entries for one user, newest first.
   * @param {string} userId
   * @param {{ page: number, limit: number }} pagination
   */
  findByUserId: (userId, { page, limit }) =>
    prisma.auditLog.findMany({
      where:   { userId },
      orderBy: { timestamp: 'desc' },
      ...toPrismaPage({ page, limit }),
    }),

  /**
   * Total audit log entries for one user — pagination metadata.
   * @param {string} userId
   */
  countByUserId: (userId) =>
    prisma.auditLog.count({ where: { userId } }),
};
