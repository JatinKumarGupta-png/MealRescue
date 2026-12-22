import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import {
  addOrganizationMember,
  createOrganization,
  getMyOrganizations,
  getOrganizationById,
  listOrganizationMembers,
  lookupGeocode,
  updateOrganization,
  uploadVerificationDocument,
} from './organizations.service.js';

export const createOrg = asyncHandler(async (req, res) => {
  const organization = await createOrganization(req.user, req.validated.body, req.ip);
  return ApiResponse.created(res, {
    message: 'Organization created successfully',
    data: { organization },
  });
});

export const getMyOrgs = asyncHandler(async (req, res) => {
  const organizations = await getMyOrganizations(req.user.id);
  return ApiResponse.success(res, {
    message: 'My organizations retrieved',
    data: { organizations },
  });
});

export const getOrgById = asyncHandler(async (req, res) => {
  const organization = await getOrganizationById(req.validated.params.id);
  return ApiResponse.success(res, {
    message: 'Organization retrieved',
    data: { organization },
  });
});

export const updateOrg = asyncHandler(async (req, res) => {
  const organization = await updateOrganization(
    req.validated.params.id,
    req.validated.body,
    req.user.id,
    req.ip
  );
  return ApiResponse.success(res, {
    message: 'Organization updated',
    data: { organization },
  });
});

export const uploadVerificationDoc = asyncHandler(async (req, res) => {
  const organization = await uploadVerificationDocument(
    req.validated.params.id,
    req.file,
    req.user.id,
    req.ip
  );
  return ApiResponse.success(res, {
    message: 'Verification document uploaded',
    data: { organization },
  });
});

export const getMembers = asyncHandler(async (req, res) => {
  const members = await listOrganizationMembers(req.validated.params.id);
  return ApiResponse.success(res, {
    message: 'Organization members retrieved',
    data: { members },
  });
});

export const postMember = asyncHandler(async (req, res) => {
  const member = await addOrganizationMember(
    req.validated.params.id,
    req.validated.body,
    req.user.id
  );
  return ApiResponse.created(res, {
    message: 'Member added to organization',
    data: { member },
  });
});

export const geocodeLookup = asyncHandler(async (req, res) => {
  const location = await lookupGeocode(req.validated.query.q);
  return ApiResponse.success(res, {
    message: 'Coordinates resolved',
    data: { location },
  });
});
