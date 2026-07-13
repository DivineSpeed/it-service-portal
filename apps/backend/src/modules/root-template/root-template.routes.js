import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireDispatcher } from '../../middleware/dispatcher.js';
import { validate } from '../../middleware/validate.js';
import { getRootTemplate, updateRootTemplate } from './root-template.controller.js';
import { updateRootTemplateSchema } from './root-template.schema.js';

const router = Router();

router.use(authenticate, requireDispatcher);

router.get('/', getRootTemplate);
router.put('/', validate(updateRootTemplateSchema), updateRootTemplate);

export default router;
