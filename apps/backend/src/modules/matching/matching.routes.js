import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/rbac.js';
import { validate } from '../../middlewares/validate.js';
import {
  getListingNgoRecommendations,
  getNgoListingRecommendations,
} from './matching.controller.js';

const router = Router();

router.use(authenticate);

router.get(
  '/listings/:listingId/ngos',
  authorize('DONOR', 'ADMIN'),
  validate({ params: z.object({ listingId: z.string().uuid('Invalid listing ID') }) }),
  getListingNgoRecommendations
);

router.get(
  '/ngos/recommended-listings',
  authorize('NGO'),
  getNgoListingRecommendations
);

export default router;
