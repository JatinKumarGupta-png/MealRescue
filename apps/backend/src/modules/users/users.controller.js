import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import {
  getUserProfile,
  getVolunteerProfile,
  listAvailableVolunteers,
  updateUserProfile,
  upsertVolunteerProfile,
} from './users.service.js';

export const getMe = asyncHandler(async (req, res) => {
  const user = await getUserProfile(req.user.id);
  return ApiResponse.success(res, {
    message: 'Profile retrieved',
    data: { user },
  });
});

export const patchMe = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user.id, req.validated.body);
  return ApiResponse.success(res, {
    message: 'Profile updated',
    data: { user },
  });
});

export const getMyVolunteerProfile = asyncHandler(async (req, res) => {
  const profile = await getVolunteerProfile(req.user.id);
  return ApiResponse.success(res, {
    message: 'Volunteer profile retrieved',
    data: { profile },
  });
});

export const putMyVolunteerProfile = asyncHandler(async (req, res) => {
  const profile = await upsertVolunteerProfile(req.user.id, req.validated.body);
  return ApiResponse.success(res, {
    message: 'Volunteer profile saved',
    data: { profile },
  });
});

export const getAvailableVolunteers = asyncHandler(async (req, res) => {
  const volunteers = await listAvailableVolunteers();
  return ApiResponse.success(res, {
    message: 'Available volunteers retrieved',
    data: { volunteers },
  });
});
