/**
 * audit.js — centralized AuditLog write helper.
 *
 * All mutation services call writeAuditLog() instead of raw prisma.auditLog.create.
 * Read queries stay in their respective services until the dedicated audit module
 * is built (planned: GET /api/v1/audit).
 */

import prisma from './storage/prisma.js';

/**
 * @param {{ action: string, entityType: string, entityId: string, details: string, userId: string }} entry
 */
export async function writeAuditLog({ action, entityType, entityId, details, detailsKey, detailsParams, userId }) {
  const storedDetails = detailsKey
    ? JSON.stringify({ k: detailsKey, p: detailsParams ?? {} })
    : (details ?? null);

  return prisma.auditLog.create({
    data: { action, entityType, entityId, details: storedDetails, userId },
  });
}
