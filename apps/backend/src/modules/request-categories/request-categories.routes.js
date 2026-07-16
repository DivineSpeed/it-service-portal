import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireAdminManager } from '../../middleware/adminManager.js';
import { validate, validateQuery } from '../../middleware/validate.js';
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
  requireAdminManager,
  validate(createRequestCategorySchema),
  createRequestCategory,
);

router.patch(
  '/:id',
  requireAdminManager,
  validate(updateRequestCategorySchema),
  updateRequestCategory,
);

router.delete(
  '/:id',
  requireAdminManager,
  deleteRequestCategory,
);

export default router;
