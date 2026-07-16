import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireAdminManager } from '../../middleware/adminManager.js';
import { validate, validateQuery } from '../../middleware/validate.js';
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
  requireAdminManager,
  validate(createRequestTypeSchema),
  createRequestType,
);

router.patch(
  '/:id',
  requireAdminManager,
  validate(updateRequestTypeSchema),
  updateRequestType,
);

router.delete(
  '/:id',
  requireAdminManager,
  deleteRequestType,
);

export default router;
