import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import {
  acknowledgePickup,
  assignVolunteer,
  getPickupById,
  listPickups,
  updatePickupStatus,
} from './pickups.service.js';

export const postPickup = asyncHandler(async (req, res) => {
  const pickup = await assignVolunteer(req.user, req.validated.body, req.ip);
  return ApiResponse.created(res, {
    message: 'Volunteer assigned to pickup',
    data: { pickup },
  });
});

export const getPickups = asyncHandler(async (req, res) => {
  const pickups = await listPickups(req.user);
  return ApiResponse.success(res, {
    message: 'Pickup assignments retrieved',
    data: { pickups },
  });
});

export const getPickup = asyncHandler(async (req, res) => {
  const pickup = await getPickupById(req.validated.params.id, req.user);
  return ApiResponse.success(res, {
    message: 'Pickup assignment retrieved',
    data: { pickup },
  });
});

export const patchAcknowledge = asyncHandler(async (req, res) => {
  const pickup = await acknowledgePickup(req.validated.params.id, req.user);
  return ApiResponse.success(res, {
    message: 'Pickup assignment acknowledged',
    data: { pickup },
  });
});

export const patchPickupStatus = asyncHandler(async (req, res) => {
  const pickup = await updatePickupStatus(
    req.validated.params.id,
    req.user,
    req.validated.body,
    req.ip
  );
  return ApiResponse.success(res, {
    message: `Pickup status updated to ${pickup.status}`,
    data: { pickup },
  });
});
