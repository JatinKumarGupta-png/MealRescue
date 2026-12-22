import prisma from '../../shared/prisma.js';
import { uploadFile } from '../../shared/storage.service.js';
import { geocodeAddress } from '../../shared/geocoding.service.js';
import { recordAuditLog } from '../../shared/audit.service.js';
import { createNotification } from '../../shared/notification.helper.js';
import ApiError from '../../utils/ApiError.js';

const DONOR_ORG_TYPES = new Set(['CANTEEN', 'RESTAURANT', 'HOSTEL']);

export async function createOrganization(user, payload, ipAddress = null) {
  if (user.role === 'DONOR' && !DONOR_ORG_TYPES.has(payload.type)) {
    throw new ApiError(403, 'Donor users can only create CANTEEN, RESTAURANT, or HOSTEL organizations');
  }
  if (user.role === 'NGO' && payload.type !== 'NGO') {
    throw new ApiError(403, 'NGO users can only create NGO organizations');
  }
  if (payload.type === 'NGO' && !payload.capacityMeals) {
    throw new ApiError(422, 'NGO organizations must specify daily capacityMeals');
  }

  const initialStatus = payload.type === 'NGO' ? 'PENDING' : 'VERIFIED';

  const org = await prisma.$transaction(async (tx) => {
    const created = await tx.organization.create({
      data: {
        name: payload.name,
        type: payload.type,
        description: payload.description || null,
        address: payload.address,
        city: payload.city,
        latitude: payload.latitude,
        longitude: payload.longitude,
        contactPhone: payload.contactPhone,
        capacityMeals: payload.capacityMeals ?? null,
        isAvailable: payload.isAvailable ?? true,
        verificationStatus: initialStatus,
      },
    });

    await tx.organizationMember.create({
      data: {
        userId: user.id,
        organizationId: created.id,
        memberRole: 'OWNER',
      },
    });

    await recordAuditLog(
      {
        actorId: user.id,
        action: 'ORGANIZATION_CREATED',
        entityType: 'Organization',
        entityId: created.id,
        metadata: { type: created.type, verificationStatus: created.verificationStatus },
        ipAddress,
      },
      tx
    );

    return created;
  });

  return org;
}

export async function getMyOrganizations(userId) {
  const memberships = await prisma.organizationMember.findMany({
    where: { userId },
    include: {
      organization: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return memberships.map((m) => ({
    ...m.organization,
    memberRole: m.memberRole,
  }));
}

export async function getOrganizationById(id) {
  const org = await prisma.organization.findUnique({
    where: { id },
    include: {
      members: {
        include: {
          user: {
            select: { id: true, name: true, email: true, role: true },
          },
        },
      },
    },
  });

  if (!org) {
    throw new ApiError(404, 'Organization not found');
  }
  return org;
}

export async function updateOrganization(id, payload, actorId, ipAddress = null) {
  const updated = await prisma.organization.update({
    where: { id },
    data: {
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      ...(payload.description !== undefined ? { description: payload.description } : {}),
      ...(payload.address !== undefined ? { address: payload.address } : {}),
      ...(payload.city !== undefined ? { city: payload.city } : {}),
      ...(payload.latitude !== undefined ? { latitude: payload.latitude } : {}),
      ...(payload.longitude !== undefined ? { longitude: payload.longitude } : {}),
      ...(payload.contactPhone !== undefined ? { contactPhone: payload.contactPhone } : {}),
      ...(payload.capacityMeals !== undefined ? { capacityMeals: payload.capacityMeals } : {}),
      ...(payload.isAvailable !== undefined ? { isAvailable: payload.isAvailable } : {}),
    },
  });

  await recordAuditLog({
    actorId,
    action: 'ORGANIZATION_UPDATED',
    entityType: 'Organization',
    entityId: updated.id,
    ipAddress,
  });

  return updated;
}

export async function uploadVerificationDocument(orgId, file, actorId, ipAddress = null) {
  if (!file) {
    throw new ApiError(400, 'Verification document file is required');
  }

  const uploaded = await uploadFile(file, 'verification-docs');

  const updated = await prisma.organization.update({
    where: { id: orgId },
    data: {
      verificationDocUrl: uploaded.url,
      verificationStatus: 'PENDING',
      verifiedById: null,
      verifiedAt: null,
    },
  });

  await recordAuditLog({
    actorId,
    action: 'NGO_VERIFICATION_DOC_UPLOADED',
    entityType: 'Organization',
    entityId: orgId,
    metadata: { docUrl: uploaded.url },
    ipAddress,
  });

  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN', isActive: true },
    select: { id: true },
  });

  await Promise.all(
    admins.map((admin) =>
      createNotification({
        userId: admin.id,
        type: 'NGO_VERIFICATION_SUBMITTED',
        title: 'NGO Verification Submitted',
        message: `${updated.name} uploaded verification documents for review.`,
        metadata: { organizationId: updated.id },
      })
    )
  );

  return updated;
}

export async function listOrganizationMembers(orgId) {
  return prisma.organizationMember.findMany({
    where: { organizationId: orgId },
    include: {
      user: {
        select: { id: true, name: true, email: true, role: true, phone: true },
      },
    },
  });
}

export async function addOrganizationMember(orgId, { email, memberRole }, actorId) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new ApiError(404, 'User with this email not found');
  }

  const existing = await prisma.organizationMember.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId: orgId } },
  });
  if (existing) {
    throw new ApiError(409, 'User is already a member of this organization');
  }

  const member = await prisma.organizationMember.create({
    data: {
      userId: user.id,
      organizationId: orgId,
      memberRole,
    },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  await recordAuditLog({
    actorId,
    action: 'ORGANIZATION_MEMBER_ADDED',
    entityType: 'Organization',
    entityId: orgId,
    metadata: { memberUserId: user.id, memberRole },
  });

  return member;
}

export async function lookupGeocode(query) {
  const result = await geocodeAddress(query);
  if (!result) {
    throw new ApiError(404, 'No coordinates found for this address. Please pin directly on the map.');
  }
  return result;
}
