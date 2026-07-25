import { sendSuccess } from '../../lib/api/respond.js';
import * as rootTemplateService from './root-template.service.js';

export async function getRootTemplate(req, res, next) {
  try {
    const content = await rootTemplateService.getRootTemplate();
    sendSuccess(res, { content });
  } catch (err) {
    next(err);
  }
}

export async function updateRootTemplate(req, res, next) {
  try {
    const content = await rootTemplateService.updateRootTemplate(req.body.content, req.user.id);
    sendSuccess(res, { content });
  } catch (err) {
    next(err);
  }
}
