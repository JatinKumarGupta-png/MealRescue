import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  getNotifications,
  patchReadAllNotifications,
  patchReadNotification,
} from './notifications.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', getNotifications);
router.patch('/read-all', patchReadAllNotifications);
router.patch(
  '/:id/read',
  validate({ params: z.object({ id: z.string().uuid('Invalid notification ID') }) }),
  patchReadNotification
);

export default router;
