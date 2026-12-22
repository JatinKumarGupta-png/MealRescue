import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import {
  cancelListing,
  createListing,
  createSafetyReport,
  getListingById,
  listListings,
  listMyDonorListings,
  updateListing,
} from './listings.service.js';

export const postListing = asyncHandler(async (req, res) => {
  const listing = await createListing(req.user, req.validated.body, req.files || [], req.ip);
  return ApiResponse.created(res, {
    message: 'Food listing published',
    data: { listing },
  });
});

export const getListings = asyncHandler(async (req, res) => {
  const listings = await listListings(req.validated.query);
  return ApiResponse.success(res, {
    message: 'Food listings retrieved',
    data: { listings },
  });
});

export const getMyListings = asyncHandler(async (req, res) => {
  const listings = await listMyDonorListings(req.user.id);
  return ApiResponse.success(res, {
    message: 'My food listings retrieved',
    data: { listings },
  });
});

export const getListing = asyncHandler(async (req, res) => {
  const listing = await getListingById(req.validated.params.id);
  return ApiResponse.success(res, {
    message: 'Food listing retrieved',
    data: { listing },
  });
});

export const patchListing = asyncHandler(async (req, res) => {
  const listing = await updateListing(
    req.validated.params.id,
    req.user,
    req.validated.body,
    req.ip
  );
  return ApiResponse.success(res, {
    message: 'Food listing updated',
    data: { listing },
  });
});

export const patchCancelListing = asyncHandler(async (req, res) => {
  const listing = await cancelListing(req.validated.params.id, req.user, req.ip);
  return ApiResponse.success(res, {
    message: 'Food listing cancelled',
    data: { listing },
  });
});

export const postSafetyReport = asyncHandler(async (req, res) => {
  const report = await createSafetyReport(
    req.validated.params.id,
    req.user,
    req.validated.body,
    req.ip
  );
  return ApiResponse.created(res, {
    message: 'Food safety report submitted for admin review',
    data: { report },
  });
});
