import { Router } from 'express';
import { UPLOAD_LIMITS } from '../../config/constants.js';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/rbac.js';
import { validate } from '../../middlewares/validate.js';
import { foodImageUpload } from '../../middlewares/upload.js';
import {
  getListing,
  getListings,
  getMyListings,
  patchCancelListing,
  patchListing,
  postListing,
  postSafetyReport,
} from './listings.controller.js';
import {
  createListingSchema,
  createSafetyReportSchema,
  listingIdParamSchema,
  listListingsQuerySchema,
  updateListingSchema,
} from './listings.validator.js';

const router = Router();

router.get('/', validate(listListingsQuerySchema), getListings);
router.get('/mine', authenticate, authorize('DONOR'), getMyListings);
router.get('/:id', validate(listingIdParamSchema), getListing);

router.post(
  '/',
  authenticate,
  authorize('DONOR'),
  foodImageUpload.array('images', UPLOAD_LIMITS.MAX_FOOD_IMAGES),
  validate(createListingSchema),
  postListing
);

router.patch('/:id', authenticate, authorize('DONOR'), validate(updateListingSchema), patchListing);
router.patch(
  '/:id/cancel',
  authenticate,
  authorize('DONOR', 'ADMIN'),
  validate(listingIdParamSchema),
  patchCancelListing
);
router.post(
  '/:id/safety-reports',
  authenticate,
  validate(createSafetyReportSchema),
  postSafetyReport
);

export default router;
