import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireAdminManager } from '../../middleware/adminManager.js';
import { validate } from '../../middleware/validate.js';
import { validateParams } from '../../middleware/validate.js';
import { z } from 'zod';

import { listRules, upsertRule, updateRule, deleteRule } from './assignment-rules.controller.js';
import { createRuleSchema, updateRuleSchema } from './assignment-rules.schema.js';

const router = Router();

router.use(authenticate, requireAdminManager);

router.get('/', listRules);
router.post('/', validate(createRuleSchema), upsertRule);
router.patch('/:id', validateParams(z.object({ id: z.string().uuid() })), validate(updateRuleSchema), updateRule);
router.delete('/:id', validateParams(z.object({ id: z.string().uuid() })), deleteRule);

export default router;

