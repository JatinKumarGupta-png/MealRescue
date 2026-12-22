import prisma from '../../shared/prisma.js';
import { uploadFile } from '../../shared/storage.service.js';
import { expireOverdueListings } from '../../shared/expirationCron.js';
import { recordAuditLog } from '../../shared/audit.service.js';
import { createNotification, notifyOrganizationMembers } from '../../shared/notification.helper.js';
import { calculateHaversineKm } from '../../utils/haversine.js';
import ApiError from '../../utils/ApiError.js';

const DONOR_TYPES = new Set(['CANTEEN', 'RESTAURANT', 'HOSTEL']);

async function resolveDonorMembership(userId, requestedOrgId) {
  const memberships = await prisma.organizationMember.findMany({
    where: { userId },
    include: { organization: true },
  });

  const donorMemberships = memberships.filter((m) => DONOR_TYPES.has(m.organization.type));
  if (donorMemberships.length === 0) {
    throw new ApiError(400, 'Please create your donor organization profile before publishing food');
  }

  if (requestedOrgId) {
    const match = donorMemberships.find((m) => m.organizationId === requestedOrgId);
    if (!match) {
      throw new ApiError(403, 'Forbidden: you do not belong to the specified donor organization');
    }
    return match;
  }

  return donorMemberships[0];
}

export async function createListing(user, payload, files = [], ipAddress = null) {
  if (payload.donorConfirmedSafety !== true) {
    throw new ApiError(422, 'Donor food safety confirmation checkbox is mandatory');
  }

  const now = new Date();
  if (new Date(payload.pickupDeadline) <= now) {
    throw new ApiError(422, 'Pickup deadline must be in the future');
  }

  const membership = await resolveDonorMembership(user.id, payload.donorOrgId);

  const uploadedImages = [];
  for (let i = 0; i < files.length; i += 1) {
    const uploaded = await uploadFile(files[i], 'food-images');
    uploadedImages.push({
      imageUrl: uploaded.url,
      storageKey: uploaded.storageKey,
      sortOrder: i,
    });
  }

  const listing = await prisma.$transaction(async (tx) => {
    const created = await tx.foodListing.create({
      data: {
        donorOrgId: membership.organizationId,
        createdById: user.id,
        title: payload.title,
        description: payload.description || null,
        category: payload.category,
        quantity: payload.quantity,
        unit: payload.unit,
        estimatedMeals: payload.estimatedMeals,
        preparedAt: new Date(payload.preparedAt),
        pickupDeadline: new Date(payload.pickupDeadline),
        storageInstructions: payload.storageInstructions,
        allergenInfo: payload.allergenInfo || null,
        donorConfirmedSafety: true,
        pickupAddress: payload.pickupAddress,
        latitude: payload.latitude,
        longitude: payload.longitude,
        status: 'AVAILABLE',
        images: uploadedImages.length > 0 ? { create: uploadedImages } : undefined,
      },
      include: {
        donorOrg: {
          select: { id: true, name: true, type: true, city: true, address: true },
        },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    await recordAuditLog(
      {
        actorId: user.id,
        action: 'FOOD_LISTING_CREATED',
        entityType: 'FoodListing',
        entityId: created.id,
        metadata: { donorOrgId: created.donorOrgId, estimatedMeals: created.estimatedMeals },
        ipAddress,
      },
      tx
    );

    return created;
  });

  return listing;
}

export async function listListings(filters = {}) {
  await expireOverdueListings();

  const statusFilter =
    filters.status === 'ALL' ? undefined : filters.status || 'AVAILABLE';

  const where = {
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.minMeals ? { estimatedMeals: { gte: filters.minMeals } } : {}),
    ...(filters.city
      ? { donorOrg: { city: { contains: filters.city, mode: 'insensitive' } } }
      : {}),
    ...(filters.search
      ? {
          OR: [
            { title: { contains: filters.search, mode: 'insensitive' } },
            { description: { contains: filters.search, mode: 'insensitive' } },
            { pickupAddress: { contains: filters.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const rows = await prisma.foodListing.findMany({
    where,
    include: {
      donorOrg: {
        select: { id: true, name: true, type: true, city: true, address: true, contactPhone: true },
      },
      images: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { rescueRequests: true, safetyReports: true } },
    },
    orderBy: [{ pickupDeadline: 'asc' }, { createdAt: 'desc' }],
  });

  let enriched = rows;
  if (filters.lat !== undefined && filters.lng !== undefined) {
    enriched = rows
      .map((item) => ({
        ...item,
        distanceKm: calculateHaversineKm(filters.lat, filters.lng, item.latitude, item.longitude),
      }))
      .filter((item) =>
        filters.maxDistanceKm ? (item.distanceKm ?? Infinity) <= filters.maxDistanceKm : true
      )
      .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  }

  return enriched;
}

export async function listMyDonorListings(userId) {
  await expireOverdueListings();

  const memberships = await prisma.organizationMember.findMany({
    where: { userId },
    select: { organizationId: true },
  });
  const orgIds = memberships.map((m) => m.organizationId);

  return prisma.foodListing.findMany({
    where: { donorOrgId: { in: orgIds } },
    include: {
      donorOrg: { select: { id: true, name: true, type: true, city: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      rescueRequests: {
        include: {
          ngoOrg: { select: { id: true, name: true, city: true, capacityMeals: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
      _count: { select: { safetyReports: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getListingById(id) {
  await expireOverdueListings();

  const listing = await prisma.foodListing.findUnique({
    where: { id },
    include: {
      donorOrg: {
        select: { id: true, name: true, type: true, city: true, address: true, contactPhone: true },
      },
      createdBy: { select: { id: true, name: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      rescueRequests: {
        include: {
          ngoOrg: { select: { id: true, name: true, city: true, verificationStatus: true } },
        },
      },
      safetyReports: {
        select: { id: true, reason: true, status: true, createdAt: true },
      },
    },
  });

  if (!listing) {
    throw new ApiError(404, 'Food listing not found');
  }

  return listing;
}

export async function updateListing(id, user, payload, ipAddress = null) {
  const existing = await prisma.foodListing.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Food listing not found');
  }

  const membership = await prisma.organizationMember.findUnique({
    where: {
      userId_organizationId: { userId: user.id, organizationId: existing.donorOrgId },
    },
  });
  if (!membership) {
    throw new ApiError(403, 'Forbidden: you do not belong to the donor organization');
  }

  if (existing.status !== 'AVAILABLE') {
    throw new ApiError(400, `Cannot edit listing in ${existing.status} status`);
  }

  if (payload.pickupDeadline && new Date(payload.pickupDeadline) <= new Date()) {
    throw new ApiError(422, 'Pickup deadline must be in the future');
  }

  const updated = await prisma.foodListing.update({
    where: { id },
    data: {
      ...(payload.title !== undefined ? { title: payload.title } : {}),
      ...(payload.description !== undefined ? { description: payload.description } : {}),
      ...(payload.category !== undefined ? { category: payload.category } : {}),
      ...(payload.quantity !== undefined ? { quantity: payload.quantity } : {}),
      ...(payload.unit !== undefined ? { unit: payload.unit } : {}),
      ...(payload.estimatedMeals !== undefined ? { estimatedMeals: payload.estimatedMeals } : {}),
      ...(payload.pickupDeadline !== undefined ? { pickupDeadline: new Date(payload.pickupDeadline) } : {}),
      ...(payload.storageInstructions !== undefined
        ? { storageInstructions: payload.storageInstructions }
        : {}),
      ...(payload.allergenInfo !== undefined ? { allergenInfo: payload.allergenInfo } : {}),
      ...(payload.pickupAddress !== undefined ? { pickupAddress: payload.pickupAddress } : {}),
      ...(payload.latitude !== undefined ? { latitude: payload.latitude } : {}),
      ...(payload.longitude !== undefined ? { longitude: payload.longitude } : {}),
    },
    include: {
      donorOrg: { select: { id: true, name: true, type: true, city: true } },
      images: { orderBy: { sortOrder: 'asc' } },
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: 'FOOD_LISTING_UPDATED',
    entityType: 'FoodListing',
    entityId: id,
    ipAddress,
  });

  return updated;
}

export async function cancelListing(id, user, ipAddress = null) {
  const existing = await prisma.foodListing.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Food listing not found');
  }

  if (user.role !== 'ADMIN') {
    const membership = await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: { userId: user.id, organizationId: existing.donorOrgId },
      },
    });
    if (!membership) {
      throw new ApiError(403, 'Forbidden: you do not belong to the donor organization');
    }
  }

  if (!['AVAILABLE', 'RESERVED'].includes(existing.status)) {
    throw new ApiError(400, `Cannot cancel listing in ${existing.status} status`);
  }

  const cancelled = await prisma.$transaction(async (tx) => {
    const updated = await tx.foodListing.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });

    const activeRequests = await tx.rescueRequest.findMany({
      where: { listingId: id, status: { in: ['PENDING', 'ACCEPTED'] } },
      select: { id: true, ngoOrgId: true },
    });

    await tx.rescueRequest.updateMany({
      where: { listingId: id, status: { in: ['PENDING', 'ACCEPTED'] } },
      data: { status: 'CANCELLED' },
    });

    await tx.pickupAssignment.updateMany({
      where: { listingId: id, status: { in: ['ASSIGNED'] } },
      data: { status: 'CANCELLED' },
    });

    await recordAuditLog(
      {
        actorId: user.id,
        action: 'FOOD_LISTING_CANCELLED',
        entityType: 'FoodListing',
        entityId: id,
        metadata: { previousStatus: existing.status },
        ipAddress,
      },
      tx
    );

    for (const reqItem of activeRequests) {
      await notifyOrganizationMembers(
        reqItem.ngoOrgId,
        {
          type: 'LISTING_CANCELLED',
          title: 'Food Listing Cancelled',
          message: `The listing "${existing.title}" has been cancelled by the donor or admin.`,
          metadata: { listingId: id },
        },
        tx
      );
    }

    return updated;
  });

  return cancelled;
}

export async function createSafetyReport(listingId, user, payload, ipAddress = null) {
  const listing = await prisma.foodListing.findUnique({ where: { id: listingId } });
  if (!listing) {
    throw new ApiError(404, 'Food listing not found');
  }

  const report = await prisma.$transaction(async (tx) => {
    const created = await tx.foodSafetyReport.create({
      data: {
        listingId,
        reportedById: user.id,
        reason: payload.reason,
        details: payload.details || null,
        status: 'OPEN',
      },
    });

    await recordAuditLog(
      {
        actorId: user.id,
        action: 'FOOD_SAFETY_REPORTED',
        entityType: 'FoodSafetyReport',
        entityId: created.id,
        metadata: { listingId, reason: payload.reason },
        ipAddress,
      },
      tx
    );

    const admins = await tx.user.findMany({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true },
    });

    await Promise.all(
      admins.map((admin) =>
        createNotification(
          {
            userId: admin.id,
            type: 'FOOD_SAFETY_REPORT',
            title: 'Food Safety Concern Reported',
            message: `Safety report opened for "${listing.title}": ${payload.reason}`,
            metadata: { listingId, reportId: created.id },
          },
          tx
        )
      )
    );

    return created;
  });

  return report;
}
