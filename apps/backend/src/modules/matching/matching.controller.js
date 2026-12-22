import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import {
  getRecommendedListingsForNgo,
  getRecommendedNgosForListing,
} from './matching.service.js';

export const getListingNgoRecommendations = asyncHandler(async (req, res) => {
  const recommendations = await getRecommendedNgosForListing(req.params.listingId);
  return ApiResponse.success(res, {
    message: 'Smart NGO recommendations generated',
    data: { recommendations },
  });
});

export const getNgoListingRecommendations = asyncHandler(async (req, res) => {
  const recommendations = await getRecommendedListingsForNgo(req.user.id);
  return ApiResponse.success(res, {
    message: 'Smart food listing recommendations generated',
    data: { recommendations },
  });
});
