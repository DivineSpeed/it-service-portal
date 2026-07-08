import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/roles.js';
import { validate, validateQuery } from '../../middleware/validate.js';
import { ROLES } from '../../lib/roles.js';
import {
  createRequestCategory,
  getRequestCategory,
  listRequestCategories,
  updateRequestCategory,
  deleteRequestCategory,
} from './request-categories.controller.js';
import {
  createRequestCategorySchema,
  updateRequestCategorySchema,
  listRequestCategoriesQuerySchema,
} from './request-categories.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(listRequestCategoriesQuerySchema), listRequestCategories);
router.get('/:id', getRequestCategory);

router.post(
  '/',
  requireRole(ROLES.IT_ADMINISTRATOR),
  validate(createRequestCategorySchema),
  createRequestCategory,
);

router.patch(
  '/:id',
  requireRole(ROLES.IT_ADMINISTRATOR),
  validate(updateRequestCategorySchema),
  updateRequestCategory,
);

router.delete(
  '/:id',
  requireRole(ROLES.IT_ADMINISTRATOR),
  deleteRequestCategory,
);

export default router;
