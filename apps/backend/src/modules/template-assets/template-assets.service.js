/**
 * Template Assets Service — admin-uploaded images (logos/diagrams) embedded
 * into a RequestType's TipTap template. Stored in the `template-assets/`
 * prefix of the shared object-storage bucket (see lib/storage/object-storage.js).
 */

import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { createError } from '../../lib/api/errors.js';
import { ERROR_CODES } from '../../lib/api/error-codes.js';
import { putObject, getObjectStream } from '../../lib/storage/object-storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Raster only — SVG deliberately excluded (stored-XSS risk via embedded
 * <script>/event handlers in admin-uploaded SVGs). */
const ALLOWED_MIME_TYPES = {
  'image/png':  'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export const MAX_SIZE_BYTES = 3 * 1024 * 1024; // 3MB

/** Matches exactly what this service ever generates — never trust a
 * client-supplied filename beyond this shape. */
const FILENAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/;

export async function uploadTemplateAsset({ buffer, mimetype, size }) {
  if (size > MAX_SIZE_BYTES) {
    throw createError(400, 'File is too large (max 3MB)', ERROR_CODES.FILE_TOO_LARGE);
  }

  const ext = ALLOWED_MIME_TYPES[mimetype];
  if (!ext) {
    throw createError(400, 'Unsupported file type — use PNG, JPEG, or WEBP', ERROR_CODES.INVALID_FILE_TYPE);
  }

  const filename = `${crypto.randomUUID()}.${ext}`;
  await putObject(`template-assets/${filename}`, buffer, mimetype);

  return { url: `/api/v1/template-assets/${filename}` };
}

export async function getTemplateAsset(filename) {
  if (!FILENAME_PATTERN.test(filename)) {
    throw createError(404, 'Template asset not found', ERROR_CODES.TEMPLATE_ASSET_NOT_FOUND);
  }

  try {
    return await getObjectStream(`template-assets/${filename}`);
  } catch {
    throw createError(404, 'Template asset not found', ERROR_CODES.TEMPLATE_ASSET_NOT_FOUND);
  }
}

/**
 * "System" assets — fixed, developer-controlled branding (currently just the
 * default letterhead logo) served through the same authenticated object-
 * storage path as admin uploads, but seeded from a local file at boot rather
 * than accepted from any client. Deliberately a small fixed whitelist, not
 * the open `uuid.ext` shape `getTemplateAsset` accepts.
 */
const SYSTEM_ASSETS = {
  'dick.png': { sourceFile: 'dick.png', contentType: 'image/png' },
};

const BRANDING_DIR = path.resolve(__dirname, '../../../assets/branding');

/** Idempotent — safe to call on every backend boot. */
export async function ensureSystemAssets() {
  for (const [name, { sourceFile, contentType }] of Object.entries(SYSTEM_ASSETS)) {
    const buffer = await fs.readFile(path.join(BRANDING_DIR, sourceFile));
    await putObject(`template-assets/system/${name}`, buffer, contentType);
  }
}

export async function getSystemAsset(name) {
  const asset = SYSTEM_ASSETS[name];
  if (!asset) {
    throw createError(404, 'Template asset not found', ERROR_CODES.TEMPLATE_ASSET_NOT_FOUND);
  }

  try {
    return await getObjectStream(`template-assets/system/${name}`);
  } catch {
    throw createError(404, 'Template asset not found', ERROR_CODES.TEMPLATE_ASSET_NOT_FOUND);
  }
}
