import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/rbac.js';
import { validate } from '../../middlewares/validate.js';
import {
  getRequests,
  patchAcceptRequest,
  patchCancelRequest,
  patchRejectRequest,
  postRequest,
} from './requests.controller.js';
import { createRescueRequestSchema, requestIdParamSchema } from './requests.validator.js';

const router = Router();

router.use(authenticate);

router.get('/', authorize('DONOR', 'NGO', 'ADMIN'), getRequests);
router.post('/', authorize('NGO'), validate(createRescueRequestSchema), postRequest);
router.patch('/:id/accept', authorize('DONOR'), validate(requestIdParamSchema), patchAcceptRequest);
router.patch('/:id/reject', authorize('DONOR'), validate(requestIdParamSchema), patchRejectRequest);
router.patch('/:id/cancel', authorize('NGO'), validate(requestIdParamSchema), patchCancelRequest);

export default router;
