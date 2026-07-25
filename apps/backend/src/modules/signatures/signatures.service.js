/**
 * Signatures Service — a user's reusable default digital signature, stored
 * in object storage (see lib/storage/object-storage.js), plus the immutable per-
 * decision snapshot taken at the moment a request is actually submitted or
 * approved. Customary signature only — not cryptographic/legally binding.
 *
 * Self-scoped by design (unlike template-assets, which is dispatcher-only):
 * any authenticated user manages their own signature.
 */

import crypto from 'crypto';
import { createError } from '../../lib/api/errors.js';
import { ERROR_CODES } from '../../lib/api/error-codes.js';
import { putObject, getObjectStream, copyObject } from '../../lib/storage/object-storage.js';
import { UserModel } from '../../models/user.model.js';

const DATA_URL_PATTERN = /^data:image\/png;base64,([a-zA-Z0-9+/]+=*)$/;
const FILENAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/;

// Generous for a canvas line-art PNG — real signatures land well under this.
export const MAX_SIZE_BYTES = 500 * 1024;

function filenameFromUrl(url) {
  return url.split('/').pop();
}

/**
 * Save a freshly-drawn signature and set it as the caller's new default.
 * @returns {Promise<{ url: string }>}
 */
export async function saveSignature(userId, dataUrl) {
  const match = DATA_URL_PATTERN.exec(dataUrl);
  if (!match) {
    throw createError(400, 'Signature must be a PNG data URL', ERROR_CODES.INVALID_SIGNATURE_IMAGE);
  }

  const buffer = Buffer.from(match[1], 'base64');
  if (buffer.length > MAX_SIZE_BYTES) {
    throw createError(400, 'Signature image is too large', ERROR_CODES.FILE_TOO_LARGE);
  }

  const filename = `${crypto.randomUUID()}.png`;
  await putObject(`signatures/${filename}`, buffer, 'image/png');

  const url = `/api/v1/signatures/${filename}`;
  await UserModel.setSignatureImage(userId, url);
  return { url };
}

export async function getSignature(filename) {
  if (!FILENAME_PATTERN.test(filename)) {
    throw createError(404, 'Signature not found', ERROR_CODES.SIGNATURE_NOT_FOUND);
  }

  try {
    return await getObjectStream(`signatures/${filename}`);
  } catch {
    throw createError(404, 'Signature not found', ERROR_CODES.SIGNATURE_NOT_FOUND);
  }
}

/**
 * Snapshot a user's current default signature into a fresh, immutable key —
 * called at the moment of actual submit/approve so the resulting URL never
 * changes even if the user later redraws their default. Throws if the user
 * has never saved one.
 *
 * @param {string|null} defaultSignatureUrl — the signing user's current `User.signatureImage`
 * @returns {Promise<string>} the new immutable snapshot URL
 */
export async function snapshotUserSignature(defaultSignatureUrl) {
  if (!defaultSignatureUrl) {
    throw createError(
      400,
      'You must save a signature before submitting or approving',
      ERROR_CODES.SIGNATURE_REQUIRED,
    );
  }

  const sourceFilename = filenameFromUrl(defaultSignatureUrl);
  if (!FILENAME_PATTERN.test(sourceFilename)) {
    throw createError(400, 'Invalid saved signature', ERROR_CODES.INVALID_SIGNATURE_IMAGE);
  }

  const destFilename = `${crypto.randomUUID()}.png`;
  await copyObject(`signatures/${sourceFilename}`, `signatures/${destFilename}`);
  return `/api/v1/signatures/${destFilename}`;
}
