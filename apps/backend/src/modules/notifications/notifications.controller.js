import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notifications.service.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const result = await listNotifications(req.user.id);
  return ApiResponse.success(res, {
    message: 'Notifications retrieved',
    data: result,
  });
});

export const patchReadNotification = asyncHandler(async (req, res) => {
  const notification = await markNotificationRead(req.params.id, req.user.id);
  return ApiResponse.success(res, {
    message: 'Notification marked as read',
    data: { notification },
  });
});

export const patchReadAllNotifications = asyncHandler(async (req, res) => {
  const updatedCount = await markAllNotificationsRead(req.user.id);
  return ApiResponse.success(res, {
    message: 'All notifications marked as read',
    data: { updatedCount },
  });
});
