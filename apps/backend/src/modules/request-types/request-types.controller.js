import { sendSuccess } from '../../lib/api/respond.js';
import { canSeeInactive } from '../../lib/authz.js';
import * as requestTypesService from './request-types.service.js';

export async function listRequestTypes(req, res, next) {
  try {
    const includeInactive =
      canSeeInactive(req.user.role) && req.query.includeInactive === 'true';

    const types = await requestTypesService.listRequestTypes({
      includeInactive,
      categoryId:   req.query.categoryId,
      categorySlug: req.query.categorySlug,
    });
    sendSuccess(res, types);
  } catch (err) {
    next(err);
  }
}

export async function getRequestType(req, res, next) {
  try {
    const type = await requestTypesService.getRequestTypeById(req.params.id, {
      viewerRole: req.user.role,
      viewerId:   req.user.id,
    });
    sendSuccess(res, type);
  } catch (err) {
    next(err);
  }
}

export async function createRequestType(req, res, next) {
  try {
    const type = await requestTypesService.createRequestType(req.body, req.user.id);
    sendSuccess(res, type, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateRequestType(req, res, next) {
  try {
    const type = await requestTypesService.updateRequestType(req.params.id, req.body, req.user.id);
    sendSuccess(res, type);
  } catch (err) {
    next(err);
  }
}

export async function deleteRequestType(req, res, next) {
  try {
    await requestTypesService.deleteRequestType(req.params.id, req.user.id);
    sendSuccess(res, null);
  } catch (err) {
    next(err);
  }
}
