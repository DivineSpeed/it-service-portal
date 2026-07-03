/**
 * Users Routes — all endpoints require authentication + IT_ADMINISTRATOR role.
 *
 * GET    /api/v1/users                  → list users (paginated + filtered)
 * GET    /api/v1/users/:id              → get single user
 * GET    /api/v1/users/:id/audit        → paginated audit log for a user
 * PATCH  /api/v1/users/:id/role         → change role
 * PATCH  /api/v1/users/:id/status       → activate / deactivate
 * PATCH  /api/v1/users/:id/force-logout → invalidate all sessions
 * PATCH  /api/v1/users/:id/manager      → assign / remove manager
 * DELETE /api/v1/users/:id              → soft-delete user
 */

import { Router } from 'express';
import { authenticate }           from '../../middleware/auth.js';
import { requireRole }            from '../../middleware/roles.js';
import { validate, validateQuery } from '../../middleware/validate.js';
import { ROLES }                  from '../../lib/roles.js';
import { paginationSchema }       from '../../lib/pagination.js';
import {
  ListUsersQuerySchema,
  UpdateRoleSchema,
  UpdateStatusSchema,
  UpdateManagerSchema,
} from './users.schema.js';
import {
  listUsers,
  getUser,
  updateRole,
  updateStatus,
  deleteUser,
  forceLogout,
  getAuditLog,
  updateManager,
  restoreUser,
} from './users.controller.js';

const router = Router();

// All users routes require a valid session + IT Administrator role
router.use(authenticate, requireRole(ROLES.IT_ADMINISTRATOR));

router.get('/',                          validateQuery(ListUsersQuerySchema), listUsers);
router.get('/:id/audit',                 validateQuery(paginationSchema),     getAuditLog);
router.get('/:id',                       getUser);
router.patch('/:id/role',                validate(UpdateRoleSchema),          updateRole);
router.patch('/:id/status',              validate(UpdateStatusSchema),        updateStatus);
router.patch('/:id/force-logout',        forceLogout);
router.patch('/:id/manager',             validate(UpdateManagerSchema),       updateManager);
router.patch('/:id/restore',             restoreUser);
router.delete('/:id',                    deleteUser);

export default router;
