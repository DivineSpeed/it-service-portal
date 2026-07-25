/**
 * Users Routes — all endpoints require authentication + IT_ADMINISTRATOR role.
 *
 * GET    /api/v1/users                 → list users (paginated, filtered, sorted)
 * GET    /api/v1/users/departments     → distinct department names (for filter dropdown)
 * GET    /api/v1/users/subsidiaries    → distinct subsidiary names (for filter dropdown)
 * GET    /api/v1/users/sites           → distinct site names (for filter dropdown)
 * GET    /api/v1/users/subsidiary-sites → subsidiaries grouped with their real sites
 * GET    /api/v1/users/:id             → get single user
 * GET    /api/v1/users/:id/team        → direct reports + pending approvals (Team tab)
 * GET    /api/v1/users/:id/audit       → paginated audit log for a user
 * PATCH  /api/v1/users/:id/role        → change role — dual-role holders only
 * PATCH  /api/v1/users/:id/status      → activate / deactivate
 * PATCH  /api/v1/users/:id/force-logout→ invalidate all sessions
 * PATCH  /api/v1/users/:id/manager     → assign / remove manager
 * PATCH  /api/v1/users/:id/profile     → set fields a real AD may not reliably supply
 * DELETE /api/v1/users/:id             → soft-delete user (?force=true bypasses the assigned-requests guard)
 */

import { Router } from 'express';
import { authenticate }            from '../../middleware/auth.js';
import { requireRole }             from '../../middleware/roles.js';
import { requireAdminManager }         from '../../middleware/adminManager.js';
import { validate, validateQuery, validateParams } from '../../middleware/validate.js';
import { ROLES }                   from '../../lib/roles.js';
import { paginationSchema }        from '../../lib/pagination.js';
import {
  ListUsersQuerySchema,
  UpdateRoleSchema,
  UpdateStatusSchema,
  UpdateManagerSchema,
  UpdateProfileSchema,
  UserIdParamsSchema,
  DeleteUserQuerySchema,
} from './users.schema.js';
import {
  listUsers,
  getDepartments,
  getSubsidiaries,
  getSites,
  getSubsidiarySites,
  getUser,
  getTeam,
  updateRole,
  updateStatus,
  deleteUser,
  forceLogout,
  getAuditLog,
  updateManager,
  updateProfile,
  restoreUser,
} from './users.controller.js';

const router = Router();

// All users routes require a valid session + IT Administrator role
router.use(authenticate, requireRole(ROLES.IT_ADMINISTRATOR));

router.get('/',              validateQuery(ListUsersQuerySchema), listUsers);
router.get('/departments',   getDepartments);
router.get('/subsidiaries',  getSubsidiaries);
router.get('/sites',         getSites);
router.get('/subsidiary-sites', getSubsidiarySites);
router.get('/:id/audit',     validateParams(UserIdParamsSchema), validateQuery(paginationSchema), getAuditLog);
router.get('/:id/team',      validateParams(UserIdParamsSchema), getTeam);
router.get('/:id',           validateParams(UserIdParamsSchema), getUser);
// Role-change tightened from "any IT_ADMINISTRATOR" to dual-role holders
// only (the Heads of IT) — a real permission reduction from prior behavior.
router.patch('/:id/role',    requireAdminManager, validateParams(UserIdParamsSchema), validate(UpdateRoleSchema), updateRole);
router.patch('/:id/status',  validateParams(UserIdParamsSchema), validate(UpdateStatusSchema),       updateStatus);
router.patch('/:id/force-logout', validateParams(UserIdParamsSchema), forceLogout);
router.patch('/:id/manager', validateParams(UserIdParamsSchema), validate(UpdateManagerSchema),      updateManager);
router.patch('/:id/profile', validateParams(UserIdParamsSchema), validate(UpdateProfileSchema),      updateProfile);
router.patch('/:id/restore', validateParams(UserIdParamsSchema), restoreUser);
router.delete('/:id',        validateParams(UserIdParamsSchema), validateQuery(DeleteUserQuerySchema), deleteUser);

export default router;
