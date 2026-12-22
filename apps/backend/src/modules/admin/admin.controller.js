import asyncHandler from '../../utils/asyncHandler.js';
import ApiResponse from '../../utils/ApiResponse.js';
import {
  listAllOrganizations,
  listAllUsers,
  listAuditLogs,
  listSafetyReports,
  resolveSafetyReport,
  updateUserStatus,
  verifyOrganization,
} from './admin.service.js';

export const getOrganizations = asyncHandler(async (req, res) => {
  const organizations = await listAllOrganizations(req.validated.query);
  return ApiResponse.success(res, {
    message: 'Organizations retrieved',
    data: { organizations },
  });
});

export const patchVerifyOrganization = asyncHandler(async (req, res) => {
  const organization = await verifyOrganization(
    req.validated.params.id,
    req.validated.body,
    req.user.id,
    req.ip
  );
  return ApiResponse.success(res, {
    message: `Organization ${organization.verificationStatus.toLowerCase()}`,
    data: { organization },
  });
});

export const getUsers = asyncHandler(async (req, res) => {
  const users = await listAllUsers();
  return ApiResponse.success(res, {
    message: 'Users retrieved',
    data: { users },
  });
});

export const patchUserStatus = asyncHandler(async (req, res) => {
  const user = await updateUserStatus(
    req.validated.params.id,
    req.validated.body,
    req.user.id,
    req.ip
  );
  return ApiResponse.success(res, {
    message: 'User status updated',
    data: { user },
  });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await listAuditLogs();
  return ApiResponse.success(res, {
    message: 'Audit logs retrieved',
    data: { logs },
  });
});

export const getSafetyReports = asyncHandler(async (req, res) => {
  const reports = await listSafetyReports();
  return ApiResponse.success(res, {
    message: 'Safety reports retrieved',
    data: { reports },
  });
});

export const patchResolveSafetyReport = asyncHandler(async (req, res) => {
  const report = await resolveSafetyReport(
    req.validated.params.id,
    req.validated.body,
    req.user.id,
    req.ip
  );
  return ApiResponse.success(res, {
    message: 'Safety report updated',
    data: { report },
  });
});
