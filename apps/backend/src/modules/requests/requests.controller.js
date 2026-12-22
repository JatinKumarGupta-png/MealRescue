import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import {
  acceptRescueRequest,
  cancelRescueRequest,
  createRescueRequest,
  listRescueRequests,
  rejectRescueRequest,
} from './requests.service.js';

export const postRequest = asyncHandler(async (req, res) => {
  const rescueRequest = await createRescueRequest(req.user, req.validated.body, req.ip);
  return ApiResponse.created(res, {
    message: 'Rescue request submitted',
    data: { request: rescueRequest },
  });
});

export const getRequests = asyncHandler(async (req, res) => {
  const requests = await listRescueRequests(req.user);
  return ApiResponse.success(res, {
    message: 'Rescue requests retrieved',
    data: { requests },
  });
});

export const patchAcceptRequest = asyncHandler(async (req, res) => {
  const rescueRequest = await acceptRescueRequest(req.validated.params.id, req.user, req.ip);
  return ApiResponse.success(res, {
    message: 'Rescue request accepted and listing reserved atomically',
    data: { request: rescueRequest },
  });
});

export const patchRejectRequest = asyncHandler(async (req, res) => {
  const rescueRequest = await rejectRescueRequest(req.validated.params.id, req.user, req.ip);
  return ApiResponse.success(res, {
    message: 'Rescue request rejected',
    data: { request: rescueRequest },
  });
});

export const patchCancelRequest = asyncHandler(async (req, res) => {
  const rescueRequest = await cancelRescueRequest(req.validated.params.id, req.user, req.ip);
  return ApiResponse.success(res, {
    message: 'Rescue request cancelled',
    data: { request: rescueRequest },
  });
});
