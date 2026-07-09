import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireDispatcher } from '../../middleware/dispatcher.js';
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
  requireDispatcher,
  validate(createRequestCategorySchema),
  createRequestCategory,
);

router.patch(
  '/:id',
  requireDispatcher,
  validate(updateRequestCategorySchema),
  updateRequestCategory,
);

router.delete(
  '/:id',
  requireDispatcher,
  deleteRequestCategory,
);

export default router;
