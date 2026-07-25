/**
 * Users Controller — HTTP layer for user management.
 * Thin handlers: parse request, call service, send response.
 */

import { sendSuccess, sendPaginated } from '../../lib/api/respond.js';
import * as usersService from './users.service.js';

// ─── GET /users ───────────────────────────────────────────────────────────────

export async function listUsers(req, res, next) {
  try {
    const { users, total, page, limit } = await usersService.listUsers(req.query);
    sendPaginated(res, users, { total, page, limit });
  } catch (err) {
    next(err);
  }
}

// ─── GET /users/:id ───────────────────────────────────────────────────────────

export async function getUser(req, res, next) {
  try {
    const user = await usersService.getUserById(req.params.id);
    sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
}

// ─── GET /users/:id/team ──────────────────────────────────────────────────────

export async function getTeam(req, res, next) {
  try {
    const team = await usersService.getUserTeam(req.params.id);
    sendSuccess(res, team);
  } catch (err) {
    next(err);
  }
}

// ─── PATCH /users/:id/role ────────────────────────────────────────────────────

export async function updateRole(req, res, next) {
  try {
    const user = await usersService.changeUserRole(
      req.user.id,        // admin performing the change
      req.params.id,      // target user
      req.body.role,
      { force: req.body.force === true },
    );
    sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
}

// ─── PATCH /users/:id/status ──────────────────────────────────────────────────

export async function updateStatus(req, res, next) {
  try {
    const user = await usersService.changeUserStatus(
      req.user.id,
      req.params.id,
      req.body.isActive,
    );
    sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
}

// ─── DELETE /users/:id ────────────────────────────────────────────────────────

export async function deleteUser(req, res, next) {
  try {
    const user = await usersService.deleteUser(
      req.user.id,
      req.params.id,
      { force: req.query.force === true },
    );
    sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
}

// ─── PATCH /users/:id/force-logout ───────────────────────────────────────────

export async function forceLogout(req, res, next) {
  try {
    const result = await usersService.forceLogoutUser(req.user.id, req.params.id);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

// ─── GET /users/:id/audit ─────────────────────────────────────────────────────

export async function getAuditLog(req, res, next) {
  try {
    const { logs, total, page, limit } = await usersService.getUserAuditLog(
      req.params.id,
      req.query,
    );
    sendPaginated(res, logs, { total, page, limit });
  } catch (err) {
    next(err);
  }
}

// ─── PATCH /users/:id/restore ────────────────────────────────────────────────

export async function restoreUser(req, res, next) {
  try {
    const user = await usersService.restoreUser(req.user.id, req.params.id);
    sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
}

// ─── PATCH /users/:id/manager ─────────────────────────────────────────────────

export async function updateManager(req, res, next) {
  try {
    const user = await usersService.reassignManager(
      req.user.id,
      req.params.id,
      req.body.managerId,
    );
    sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
}

// ─── PATCH /users/:id/profile ─────────────────────────────────────────────────

export async function updateProfile(req, res, next) {
  try {
    const user = await usersService.updateUserProfile(
      req.user.id,
      req.params.id,
      req.body,
    );
    sendSuccess(res, { user });
  } catch (err) {
    next(err);
  }
}

// ─── GET /users/departments ───────────────────────────────────────────────────

export async function getDepartments(req, res, next) {
  try {
    const departments = await usersService.getDistinctDepartments();
    sendSuccess(res, { departments });
  } catch (err) {
    next(err);
  }
}

// ─── GET /users/subsidiaries ──────────────────────────────────────────────────

export async function getSubsidiaries(req, res, next) {
  try {
    const subsidiaries = await usersService.getDistinctSubsidiaries();
    sendSuccess(res, { subsidiaries });
  } catch (err) {
    next(err);
  }
}

// ─── GET /users/sites ─────────────────────────────────────────────────────────

export async function getSites(req, res, next) {
  try {
    const sites = await usersService.getDistinctSites();
    sendSuccess(res, { sites });
  } catch (err) {
    next(err);
  }
}

// ─── GET /users/subsidiary-sites ──────────────────────────────────────────────

export async function getSubsidiarySites(req, res, next) {
  try {
    const subsidiarySites = await usersService.getSubsidiarySites();
    sendSuccess(res, { subsidiarySites });
  } catch (err) {
    next(err);
  }
}
