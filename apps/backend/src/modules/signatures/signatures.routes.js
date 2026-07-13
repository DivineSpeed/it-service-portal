import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { saveSignatureSchema } from './signatures.schema.js';
import { saveSignature, getSignature } from './signatures.controller.js';

const router = Router();

router.use(authenticate);

// Self-scoped — any authenticated user manages their own signature.
router.post('/', validate(saveSignatureSchema), saveSignature);
router.get('/:filename', getSignature);

export default router;
