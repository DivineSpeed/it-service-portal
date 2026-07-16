import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireAdminManager } from '../../middleware/adminManager.js';
import { validate } from '../../middleware/validate.js';
import { getRootTemplate, updateRootTemplate } from './root-template.controller.js';
import { updateRootTemplateSchema } from './root-template.schema.js';

const router = Router();

router.use(authenticate, requireAdminManager);

router.get('/', getRootTemplate);
router.put('/', validate(updateRootTemplateSchema), updateRootTemplate);

export default router;
