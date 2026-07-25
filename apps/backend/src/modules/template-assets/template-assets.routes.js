import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../../middleware/auth.js';
import { requireAdminManager } from '../../middleware/adminManager.js';
import { createError } from '../../lib/api/errors.js';
import { ERROR_CODES } from '../../lib/api/error-codes.js';
import { MAX_SIZE_BYTES } from './template-assets.service.js';
import { uploadTemplateAsset, getTemplateAsset, getSystemAsset } from './template-assets.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_BYTES },
});

function handleUpload(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return next(createError(400, 'File is too large (max 3MB)', ERROR_CODES.FILE_TOO_LARGE));
    }
    if (err) return next(err);
    next();
  });
}

const router = Router();

router.use(authenticate);

// Only dispatchers author templates — same gate as request-types create/update.
router.post('/', requireAdminManager, handleUpload, uploadTemplateAsset);

// Fixed, developer-seeded branding (e.g. the default letterhead logo) —
// registered before the open `/:filename` route since it's a distinct,
// two-segment path (`/system/dick.png`) and a small whitelist, not the
// uuid.ext shape uploads generate.
router.get('/system/:name', getSystemAsset);

// Any authenticated user needs to see branding when filling/approving a
// request against a template that uses an uploaded image.
router.get('/:filename', getTemplateAsset);

export default router;
