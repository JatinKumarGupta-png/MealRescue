import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/rbac.js';
import { validate } from '../../middlewares/validate.js';
import {
  getPickup,
  getPickups,
  patchAcknowledge,
  patchPickupStatus,
  postPickup,
} from './pickups.controller.js';
import {
  assignPickupSchema,
  pickupIdParamSchema,
  updatePickupStatusSchema,
} from './pickups.validator.js';

const router = Router();

router.use(authenticate);

router.get('/', getPickups);
router.get('/:id', validate(pickupIdParamSchema), getPickup);
router.post('/', authorize('NGO', 'DONOR', 'ADMIN'), validate(assignPickupSchema), postPickup);
router.patch(
  '/:id/acknowledge',
  authorize('VOLUNTEER'),
  validate(pickupIdParamSchema),
  patchAcknowledge
);
router.patch(
  '/:id/status',
  authorize('VOLUNTEER', 'NGO', 'DONOR', 'ADMIN'),
  validate(updatePickupStatusSchema),
  patchPickupStatus
);

export default router;
