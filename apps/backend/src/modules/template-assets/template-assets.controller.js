import { sendSuccess } from '../../lib/api/respond.js';
import { createError } from '../../lib/api/errors.js';
import { ERROR_CODES } from '../../lib/api/error-codes.js';
import * as templateAssetsService from './template-assets.service.js';

export async function uploadTemplateAsset(req, res, next) {
  try {
    if (!req.file) {
      throw createError(400, 'No file provided', ERROR_CODES.INVALID_FILE_TYPE);
    }
    const result = await templateAssetsService.uploadTemplateAsset({
      buffer:   req.file.buffer,
      mimetype: req.file.mimetype,
      size:     req.file.size,
    });
    sendSuccess(res, result, 201);
  } catch (err) {
    next(err);
  }
}

export async function getTemplateAsset(req, res, next) {
  try {
    const { stream, contentType } = await templateAssetsService.getTemplateAsset(req.params.filename);
    res.setHeader('Content-Type', contentType ?? 'application/octet-stream');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}

export async function getSystemAsset(req, res, next) {
  try {
    const { stream, contentType } = await templateAssetsService.getSystemAsset(req.params.name);
    res.setHeader('Content-Type', contentType ?? 'application/octet-stream');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
}
