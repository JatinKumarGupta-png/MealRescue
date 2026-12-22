import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/rbac.js';
import { validate } from '../../middlewares/validate.js';
import {
  getAvailableVolunteers,
  getMe,
  getMyVolunteerProfile,
  patchMe,
  putMyVolunteerProfile,
} from './users.controller.js';
import { updateMeSchema, upsertVolunteerProfileSchema } from './users.validator.js';

const router = Router();

router.use(authenticate);

router.get('/me', getMe);
router.patch('/me', validate(updateMeSchema), patchMe);

router.get('/volunteer-profile', authorize('VOLUNTEER'), getMyVolunteerProfile);
router.put(
  '/volunteer-profile',
  authorize('VOLUNTEER'),
  validate(upsertVolunteerProfileSchema),
  putMyVolunteerProfile
);

router.get('/volunteers/available', authorize('NGO', 'DONOR', 'ADMIN'), getAvailableVolunteers);

export default router;
