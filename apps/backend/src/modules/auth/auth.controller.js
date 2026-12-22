import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import { COOKIE_NAMES } from '../../config/constants.js';
import {
  clearAuthCookies,
  loginUser,
  refreshSession,
  registerUser,
  setAuthCookies,
} from './auth.service.js';

export const register = asyncHandler(async (req, res) => {
  const { user, tokens } = await registerUser(req.validated.body, req.ip);
  setAuthCookies(res, tokens);
  return ApiResponse.created(res, {
    message: 'Registration successful',
    data: { user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, tokens } = await loginUser(req.validated.body, req.ip);
  setAuthCookies(res, tokens);
  return ApiResponse.success(res, {
    message: 'Login successful',
    data: { user },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN];
  const { user, tokens } = await refreshSession(token);
  setAuthCookies(res, tokens);
  return ApiResponse.success(res, {
    message: 'Session refreshed',
    data: { user },
  });
});

export const logout = asyncHandler(async (req, res) => {
  clearAuthCookies(res);
  return ApiResponse.success(res, {
    message: 'Logged out successfully',
    data: null,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return ApiResponse.success(res, {
    message: 'Current user profile',
    data: { user: req.user },
  });
});
