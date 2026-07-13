import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireDispatcher } from '../../middleware/dispatcher.js';
import { validate, validateQuery, validateParams } from '../../middleware/validate.js';
import {
  createRequest,
  getRequest,
  getRequestPdf,
  listRequests,
  updateRequest,
  submitRequest,
  listPendingApprovals,
  approveRequest,
  rejectRequest,
  assignRequest,
  startRequest,
  completeRequest,
} from './requests.controller.js';
import {
  createRequestSchema,
  updateRequestSchema,
  listRequestsQuerySchema,
  requestIdParamsSchema,
  approveRequestSchema,
  rejectRequestSchema,
  listPendingApprovalQuerySchema,
  assignRequestSchema,
} from './requests.schema.js';

const router = Router();

router.use(authenticate);

router.get('/', validateQuery(listRequestsQuerySchema), listRequests);
router.get('/pending-approval', validateQuery(listPendingApprovalQuerySchema), listPendingApprovals);
router.post('/', validate(createRequestSchema), createRequest);
router.post('/:id/submit', validateParams(requestIdParamsSchema), submitRequest);
router.post('/:id/approve', validateParams(requestIdParamsSchema), validate(approveRequestSchema), approveRequest);
router.post('/:id/reject', validateParams(requestIdParamsSchema), validate(rejectRequestSchema), rejectRequest);
router.patch('/:id/assign', requireDispatcher, validateParams(requestIdParamsSchema), validate(assignRequestSchema), assignRequest);
router.post('/:id/start', validateParams(requestIdParamsSchema), startRequest);
router.post('/:id/complete', validateParams(requestIdParamsSchema), completeRequest);
router.get('/:id/pdf', validateParams(requestIdParamsSchema), getRequestPdf);
router.get('/:id', validateParams(requestIdParamsSchema), getRequest);
router.patch('/:id', validateParams(requestIdParamsSchema), validate(updateRequestSchema), updateRequest);

export default router;
