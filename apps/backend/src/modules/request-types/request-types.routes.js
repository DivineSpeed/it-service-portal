import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/roles.js';
import { validate, validateQuery } from '../../middleware/validate.js';
import { ROLES } from '../../lib/roles.js';
import {
  createRequestType,
  getRequestType,
  listRequestTypes,
  updateRequestType,
  deleteRequestType,
} from './request-types.controller.js';
import {
  createRequestTypeSchema,
  updateRequestTypeSchema,
  listRequestTypesQuerySchema,
} from './request-types.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(listRequestTypesQuerySchema), listRequestTypes);
router.get('/:id', getRequestType);

router.post(
  '/',
  requireRole(ROLES.IT_ADMINISTRATOR),
  validate(createRequestTypeSchema),
  createRequestType,
);

router.patch(
  '/:id',
  requireRole(ROLES.IT_ADMINISTRATOR),
  validate(updateRequestTypeSchema),
  updateRequestType,
);

router.delete(
  '/:id',
  requireRole(ROLES.IT_ADMINISTRATOR),
  deleteRequestType,
);

export default router;
