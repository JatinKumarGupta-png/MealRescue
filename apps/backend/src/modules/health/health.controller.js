import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import { checkHealth } from './health.service.js';

export const getHealth = asyncHandler(async (req, res) => {
  const health = await checkHealth();
  const statusCode = health.database === 'connected' ? 200 : 503;

  return ApiResponse.success(res, {
    statusCode,
    message: health.database === 'connected' ? 'MealRescue API is healthy' : 'Database unavailable',
    data: health,
  });
});
