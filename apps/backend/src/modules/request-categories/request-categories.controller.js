import { sendSuccess } from '../../lib/respond.js';
import { ROLES } from '../../lib/roles.js';
import * as requestCategoriesService from './request-categories.service.js';

export async function listRequestCategories(req, res, next) {
  try {
    const isAdmin = req.user.role === ROLES.IT_ADMINISTRATOR;
    const includeInactive = isAdmin && req.query.includeInactive === 'true';
    const includeTypes = req.query.includeTypes === 'true';

    const categories = await requestCategoriesService.listRequestCategories({
      includeInactive,
      includeTypes,
    });
    sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
}

export async function getRequestCategory(req, res, next) {
  try {
    const includeTypes = req.query.includeTypes === 'true';
    const category = await requestCategoriesService.getRequestCategoryById(req.params.id, {
      viewerRole:   req.user.role,
      includeTypes,
    });
    sendSuccess(res, category);
  } catch (err) {
    next(err);
  }
}

export async function createRequestCategory(req, res, next) {
  try {
    const category = await requestCategoriesService.createRequestCategory(req.body, req.user.id);
    sendSuccess(res, category, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateRequestCategory(req, res, next) {
  try {
    const category = await requestCategoriesService.updateRequestCategory(
      req.params.id,
      req.body,
      req.user.id,
    );
    sendSuccess(res, category);
  } catch (err) {
    next(err);
  }
}

export async function deleteRequestCategory(req, res, next) {
  try {
    await requestCategoriesService.deleteRequestCategory(req.params.id, req.user.id);
    sendSuccess(res, null);
  } catch (err) {
    next(err);
  }
}
