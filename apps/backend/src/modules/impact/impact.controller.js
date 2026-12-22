import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import { getMyOrganizationImpact, getPlatformImpactSummary } from './impact.service.js';

export const getImpactSummary = asyncHandler(async (req, res) => {
  const summary = await getPlatformImpactSummary();
  return ApiResponse.success(res, {
    message: 'Platform impact summary computed from delivered rescues',
    data: { impact: summary },
  });
});

export const getMyImpact = asyncHandler(async (req, res) => {
  const impact = await getMyOrganizationImpact(req.user);
  return ApiResponse.success(res, {
    message: 'Organization/user impact retrieved',
    data: { impact },
  });
});
