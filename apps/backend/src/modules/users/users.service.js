import prisma from '../../shared/prisma.js';
import ApiError from '../../utils/ApiError.js';

export async function getUserProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      isActive: true,
      isSuspended: true,
      createdAt: true,
      memberships: {
        include: { organization: true },
      },
      volunteerProfile: true,
    },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return user;
}

export async function updateUserProfile(userId, data) {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
    },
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
  });
  return updated;
}

export async function getVolunteerProfile(userId) {
  return prisma.volunteerProfile.findUnique({
    where: { userId },
    include: {
      organization: {
        select: { id: true, name: true, type: true, city: true },
      },
    },
  });
}

export async function upsertVolunteerProfile(userId, payload) {
  if (payload.organizationId) {
    const org = await prisma.organization.findUnique({
      where: { id: payload.organizationId },
    });
    if (!org) {
      throw new ApiError(404, 'Affiliated organization not found');
    }
  }

  return prisma.volunteerProfile.upsert({
    where: { userId },
    update: {
      vehicleType: payload.vehicleType,
      maxCapacityKg: payload.maxCapacityKg,
      isAvailable: payload.isAvailable,
      organizationId: payload.organizationId ?? null,
      currentLat: payload.currentLat ?? null,
      currentLng: payload.currentLng ?? null,
    },
    create: {
      userId,
      vehicleType: payload.vehicleType,
      maxCapacityKg: payload.maxCapacityKg,
      isAvailable: payload.isAvailable,
      organizationId: payload.organizationId ?? null,
      currentLat: payload.currentLat ?? null,
      currentLng: payload.currentLng ?? null,
    },
    include: {
      organization: {
        select: { id: true, name: true, type: true, city: true },
      },
    },
  });
}

export async function listAvailableVolunteers() {
  return prisma.user.findMany({
    where: {
      role: 'VOLUNTEER',
      isActive: true,
      isSuspended: false,
      volunteerProfile: {
        isAvailable: true,
      },
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      volunteerProfile: true,
    },
    orderBy: { name: 'asc' },
  });
}
