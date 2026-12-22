import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { getImpactSummary, getMyImpact } from './impact.controller.js';

const router = Router();

router.get('/summary', getImpactSummary);
router.get('/my', authenticate, getMyImpact);

export default router;
