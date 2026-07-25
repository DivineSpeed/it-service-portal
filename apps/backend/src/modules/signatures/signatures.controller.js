import { sendSuccess } from '../../lib/api/respond.js';
import * as signaturesService from './signatures.service.js';

export async function saveSignature(req, res, next) {
  try {
    const result = await signaturesService.saveSignature(req.user.id, req.body.dataUrl);
    sendSuccess(res, result, 201);
  } catch (err) {
    next(err);
  }
}

export async function getSignature(req, res, next) {
  try {
    const { stream, contentType } = await signaturesService.getSignature(req.params.filename);
    res.setHeader('Content-Type', contentType ?? 'image/png');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}
