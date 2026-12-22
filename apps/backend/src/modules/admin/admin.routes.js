import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/rbac.js';
import { validate } from '../../middlewares/validate.js';
import {
  getAuditLogs,
  getOrganizations,
  getSafetyReports,
  getUsers,
  patchResolveSafetyReport,
  patchUserStatus,
  patchVerifyOrganization,
} from './admin.controller.js';
import {
  listOrgsQuerySchema,
  resolveSafetyReportSchema,
  updateUserStatusSchema,
  verifyOrgSchema,
} from './admin.validator.js';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/organizations', validate(listOrgsQuerySchema), getOrganizations);
router.patch('/organizations/:id/verify', validate(verifyOrgSchema), patchVerifyOrganization);
router.get('/users', getUsers);
router.patch('/users/:id/status', validate(updateUserStatusSchema), patchUserStatus);
router.get('/audit-logs', getAuditLogs);
router.get('/safety-reports', getSafetyReports);
router.patch('/safety-reports/:id', validate(resolveSafetyReportSchema), patchResolveSafetyReport);

export default router;
