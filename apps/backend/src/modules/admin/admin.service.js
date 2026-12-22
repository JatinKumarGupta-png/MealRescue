import prisma from '../../shared/prisma.js';
import { recordAuditLog } from '../../shared/audit.service.js';
import { notifyOrganizationMembers } from '../../shared/notification.helper.js';
import ApiError from '../../utils/ApiError.js';

export async function listAllOrganizations(filters = {}) {
  return prisma.organization.findMany({
    where: {
      ...(filters.verificationStatus ? { verificationStatus: filters.verificationStatus } : {}),
      ...(filters.type ? { type: filters.type } : {}),
    },
    include: {
      verifiedBy: { select: { id: true, name: true, email: true } },
      _count: { select: { members: true, foodListings: true, rescueRequests: true } },
    },
    orderBy: [{ verificationStatus: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function verifyOrganization(orgId, { status, note }, adminId, ipAddress = null) {
  const existing = await prisma.organization.findUnique({ where: { id: orgId } });
  if (!existing) {
    throw new ApiError(404, 'Organization not found');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.update({
      where: { id: orgId },
      data: {
        verificationStatus: status,
        verifiedById: adminId,
        verifiedAt: new Date(),
      },
    });

    await recordAuditLog(
      {
        actorId: adminId,
        action: `ORGANIZATION_${status}`,
        entityType: 'Organization',
        entityId: orgId,
        metadata: { note: note || null, previousStatus: existing.verificationStatus },
        ipAddress,
      },
      tx
    );

    await notifyOrganizationMembers(
      orgId,
      {
        type: `ORGANIZATION_${status}`,
        title: `Organization ${status === 'VERIFIED' ? 'Verified' : 'Rejected'}`,
        message:
          status === 'VERIFIED'
            ? `${org.name} is now verified and can submit rescue requests.`
            : `${org.name} verification was rejected.${note ? ` Reason: ${note}` : ''}`,
        metadata: { organizationId: orgId, status },
      },
      tx
    );

    return org;
  });

  return updated;
}

export async function listAllUsers() {
  return prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      isActive: true,
      isSuspended: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateUserStatus(userId, payload, adminId, ipAddress = null) {
  if (userId === adminId) {
    throw new ApiError(400, 'Administrators cannot suspend or deactivate their own account');
  }

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) {
    throw new ApiError(404, 'User not found');
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(payload.isSuspended !== undefined ? { isSuspended: payload.isSuspended } : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
      isSuspended: true,
    },
  });

  await recordAuditLog({
    actorId: adminId,
    action: 'USER_STATUS_UPDATED',
    entityType: 'User',
    entityId: userId,
    metadata: payload,
    ipAddress,
  });

  return updated;
}

export async function listAuditLogs(limit = 50) {
  return prisma.auditLog.findMany({
    take: limit,
    include: {
      actor: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listSafetyReports() {
  return prisma.foodSafetyReport.findMany({
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          status: true,
          donorOrg: { select: { id: true, name: true } },
        },
      },
      reportedBy: { select: { id: true, name: true, email: true, role: true } },
      resolvedBy: { select: { id: true, name: true } },
    },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  });
}

export async function resolveSafetyReport(reportId, { status, resolutionNote }, adminId, ipAddress = null) {
  const existing = await prisma.foodSafetyReport.findUnique({ where: { id: reportId } });
  if (!existing) {
    throw new ApiError(404, 'Safety report not found');
  }

  const updated = await prisma.foodSafetyReport.update({
    where: { id: reportId },
    data: {
      status,
      resolvedById: adminId,
      resolutionNote: resolutionNote || null,
    },
  });

  await recordAuditLog({
    actorId: adminId,
    action: `SAFETY_REPORT_${status}`,
    entityType: 'FoodSafetyReport',
    entityId: reportId,
    metadata: { listingId: existing.listingId, resolutionNote: resolutionNote || null },
    ipAddress,
  });

  return updated;
}
