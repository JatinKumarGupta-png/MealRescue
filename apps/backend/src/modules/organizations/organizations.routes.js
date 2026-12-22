import { Router } from 'express';
import { authenticate } from '../../middlewares/auth.js';
import { authorize } from '../../middlewares/rbac.js';
import { requireOrgMember } from '../../middlewares/orgAccess.js';
import { validate } from '../../middlewares/validate.js';
import { verificationDocUpload } from '../../middlewares/upload.js';
import {
  createOrg,
  geocodeLookup,
  getMembers,
  getMyOrgs,
  getOrgById,
  postMember,
  updateOrg,
  uploadVerificationDoc,
} from './organizations.controller.js';
import {
  addMemberSchema,
  createOrgSchema,
  geocodeQuerySchema,
  orgIdParamSchema,
  updateOrgSchema,
} from './organizations.validator.js';

const router = Router();

router.use(authenticate);

router.get('/geocode', validate(geocodeQuerySchema), geocodeLookup);
router.get('/mine', authorize('DONOR', 'NGO'), getMyOrgs);
router.post('/', authorize('DONOR', 'NGO'), validate(createOrgSchema), createOrg);
router.get('/:id', validate(orgIdParamSchema), getOrgById);
router.patch(
  '/:id',
  authorize('DONOR', 'NGO', 'ADMIN'),
  validate(updateOrgSchema),
  requireOrgMember({ paramName: 'id', allowedMemberRoles: ['OWNER', 'MANAGER'], allowAdmin: true }),
  updateOrg
);
router.post(
  '/:id/verification-doc',
  authorize('NGO'),
  validate(orgIdParamSchema),
  requireOrgMember({ paramName: 'id', allowedMemberRoles: ['OWNER', 'MANAGER'] }),
  verificationDocUpload.single('document'),
  uploadVerificationDoc
);
router.get(
  '/:id/members',
  validate(orgIdParamSchema),
  requireOrgMember({ paramName: 'id', allowAdmin: true }),
  getMembers
);
router.post(
  '/:id/members',
  validate(addMemberSchema),
  requireOrgMember({ paramName: 'id', allowedMemberRoles: ['OWNER', 'MANAGER'] }),
  postMember
);

export default router;
