import { sendSuccess, sendPaginated } from '../../lib/api/respond.js';
import * as requestsService from './service/requests.service.js';

export async function listRequests(req, res, next) {
  try {
    const { requests, total, page, limit } = await requestsService.listRequests(
      req.user,
      req.query,
    );
    sendPaginated(res, requests, { total, page, limit });
  } catch (err) {
    next(err);
  }
}

export async function getRequest(req, res, next) {
  try {
    const request = await requestsService.getRequestById(req.params.id, req.user);
    sendSuccess(res, request);
  } catch (err) {
    next(err);
  }
}

export async function getRequestPdf(req, res, next) {
  try {
    const { stream, contentType } = await requestsService.getRequestPdf(req.params.id, req.user);
    res.setHeader('Content-Type', contentType ?? 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="request-${req.params.id}.pdf"`);
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}

export async function createRequest(req, res, next) {
  try {
    const request = await requestsService.createRequest(req.body, req.user);
    sendSuccess(res, request, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateRequest(req, res, next) {
  try {
    const request = await requestsService.updateRequest(req.params.id, req.body, req.user);
    sendSuccess(res, request);
  } catch (err) {
    next(err);
  }
}

export async function submitRequest(req, res, next) {
  try {
    const request = await requestsService.submitRequest(req.params.id, req.user);
    sendSuccess(res, request);
  } catch (err) {
    next(err);
  }
}

export async function listPendingApprovals(req, res, next) {
  try {
    const { requests, total, page, limit } = await requestsService.listPendingApprovals(
      req.user,
      req.query,
    );
    sendPaginated(res, requests, { total, page, limit });
  } catch (err) {
    next(err);
  }
}

export async function listApprovalHistory(req, res, next) {
  try {
    const { requests, total, page, limit } = await requestsService.listApprovalHistory(
      req.user,
      req.query,
    );
    sendPaginated(res, requests, { total, page, limit });
  } catch (err) {
    next(err);
  }
}

export async function approveRequest(req, res, next) {
  try {
    const request = await requestsService.approveRequest(
      req.params.id,
      req.body,
      req.user,
    );
    sendSuccess(res, request);
  } catch (err) {
    next(err);
  }
}

export async function rejectRequest(req, res, next) {
  try {
    const request = await requestsService.rejectRequest(
      req.params.id,
      req.body,
      req.user,
    );
    sendSuccess(res, request);
  } catch (err) {
    next(err);
  }
}

export async function assignRequest(req, res, next) {
  try {
    const request = await requestsService.assignRequest(
      req.params.id,
      req.body,
      req.user,
    );
    sendSuccess(res, request);
  } catch (err) {
    next(err);
  }
}

export async function startRequest(req, res, next) {
  try {
    const request = await requestsService.startRequest(req.params.id, req.user);
    sendSuccess(res, request);
  } catch (err) {
    next(err);
  }
}

export async function completeRequest(req, res, next) {
  try {
    const request = await requestsService.completeRequest(req.params.id, req.user, req.body);
    sendSuccess(res, request);
  } catch (err) {
    next(err);
  }
}
