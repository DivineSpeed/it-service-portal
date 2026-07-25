import { sendSuccess } from '../../lib/api/respond.js';
import * as service from './assignment-rules.service.js';

export async function listRules(req, res, next) {
  try {
    const rules = await service.listRules();
    sendSuccess(res, rules);
  } catch (e) { next(e); }
}

export async function upsertRule(req, res, next) {
  try {
    const rule = await service.upsertRule(req.body);
    sendSuccess(res, rule, 201);
  } catch (e) { next(e); }
}

export async function updateRule(req, res, next) {
  try {
    const rule = await service.updateRule(req.params.id, req.body);
    sendSuccess(res, rule);
  } catch (e) { next(e); }
}

export async function deleteRule(req, res, next) {
  try {
    const rule = await service.deleteRule(req.params.id);
    sendSuccess(res, rule);
  } catch (e) { next(e); }
}

