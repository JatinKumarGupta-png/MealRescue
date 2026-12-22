import prisma from '../../shared/prisma.js';
import { expireOverdueListings } from '../../shared/expirationCron.js';
import { recordAuditLog } from '../../shared/audit.service.js';
import { notifyOrganizationMembers } from '../../shared/notification.helper.js';
import { scoreListingNgoMatch } from '../matching/matching.service.js';
import ApiError from '../../utils/ApiError.js';

async function resolveNgoMembership(userId, requestedNgoOrgId) {
  const memberships = await prisma.organizationMember.findMany({
    where: {
      userId,
      organization: { type: 'NGO' },
    },
    include: { organization: true },
  });

  if (memberships.length === 0) {
    throw new ApiError(400, 'Please create your NGO organization profile before submitting requests');
  }

  const membership = requestedNgoOrgId
    ? memberships.find((m) => m.organizationId === requestedNgoOrgId)
    : memberships[0];

  if (!membership) {
    throw new ApiError(403, 'Forbidden: you do not belong to the specified NGO organization');
  }

  return membership;
}

export async function createRescueRequest(user, payload, ipAddress = null) {
  await expireOverdueListings();

  const membership = await resolveNgoMembership(user.id, payload.ngoOrgId);
  const ngoOrg = membership.organization;

  if (ngoOrg.verificationStatus !== 'VERIFIED') {
    throw new ApiError(403, 'Only VERIFIED NGOs can submit food rescue requests');
  }

  const listing = await prisma.foodListing.findUnique({
    where: { id: payload.listingId },
  });
  if (!listing) {
    throw new ApiError(404, 'Food listing not found');
  }

  if (listing.status !== 'AVAILABLE' || new Date(listing.pickupDeadline) <= new Date()) {
    throw new ApiError(409, 'Food listing is no longer available for rescue requests');
  }

  const existingPending = await prisma.rescueRequest.findFirst({
    where: {
      listingId: listing.id,
      ngoOrgId: ngoOrg.id,
      status: 'PENDING',
    },
  });
  if (existingPending) {
    throw new ApiError(409, 'Your NGO already has an active pending request for this listing');
  }

  const match = scoreListingNgoMatch(listing, ngoOrg);

  const created = await prisma.$transaction(async (tx) => {
    const reqRecord = await tx.rescueRequest.create({
      data: {
        listingId: listing.id,
        ngoOrgId: ngoOrg.id,
        requestedById: user.id,
        note: payload.note || null,
        matchScore: match.score,
        matchReasons: match.reasons,
        status: 'PENDING',
      },
      include: {
        listing: {
          select: { id: true, title: true, status: true, estimatedMeals: true, pickupDeadline: true },
        },
        ngoOrg: {
          select: { id: true, name: true, city: true, capacityMeals: true, verificationStatus: true },
        },
      },
    });

    await recordAuditLog(
      {
        actorId: user.id,
        action: 'RESCUE_REQUEST_SUBMITTED',
        entityType: 'RescueRequest',
        entityId: reqRecord.id,
        metadata: { listingId: listing.id, ngoOrgId: ngoOrg.id, matchScore: match.score },
        ipAddress,
      },
      tx
    );

    await notifyOrganizationMembers(
      listing.donorOrgId,
      {
        type: 'RESCUE_REQUEST_RECEIVED',
        title: 'New Rescue Request Received',
        message: `${ngoOrg.name} requested "${listing.title}" (Match Score: ${match.score}/100).`,
        metadata: { requestId: reqRecord.id, listingId: listing.id },
      },
      tx
    );

    return reqRecord;
  });

  return created;
}

export async function listRescueRequests(user) {
  const memberships = await prisma.organizationMember.findMany({
    where: { userId: user.id },
    select: { organizationId: true },
  });
  const orgIds = memberships.map((m) => m.organizationId);

  let where = {};
  if (user.role === 'NGO') {
    where = { ngoOrgId: { in: orgIds } };
  } else if (user.role === 'DONOR') {
    where = { listing: { donorOrgId: { in: orgIds } } };
  }

  return prisma.rescueRequest.findMany({
    where,
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          status: true,
          estimatedMeals: true,
          quantity: true,
          unit: true,
          pickupAddress: true,
          pickupDeadline: true,
          donorOrgId: true,
          donorOrg: { select: { id: true, name: true, city: true, address: true } },
        },
      },
      ngoOrg: {
        select: {
          id: true,
          name: true,
          city: true,
          address: true,
          capacityMeals: true,
          verificationStatus: true,
        },
      },
      pickupAssignment: {
        include: {
          volunteer: { select: { id: true, name: true, phone: true } },
        },
      },
    },
    orderBy: [{ createdAt: 'desc' }],
  });
}

/**
 * Atomic Claim Acceptance Transaction:
 * Uses conditional updateMany on FoodListing (`status = 'AVAILABLE'` & `pickupDeadline > now`)
 * so concurrent acceptance calls strictly result in 1 winner and 409 Conflict for all others.
 */
export async function acceptRescueRequest(requestId, user, ipAddress = null) {
  const target = await prisma.rescueRequest.findUnique({
    where: { id: requestId },
    include: {
      listing: true,
      ngoOrg: { select: { id: true, name: true } },
    },
  });

  if (!target) {
    throw new ApiError(404, 'Rescue request not found');
  }

  const membership = await prisma.organizationMember.findUnique({
    where: {
      userId_organizationId: {
        userId: user.id,
        organizationId: target.listing.donorOrgId,
      },
    },
  });
  if (!membership) {
    throw new ApiError(403, 'Forbidden: only the donor organization can accept this request');
  }

  if (target.status !== 'PENDING') {
    throw new ApiError(409, `Cannot accept request in ${target.status} status`);
  }

  const now = new Date();

  const accepted = await prisma.$transaction(async (tx) => {
    const claimed = await tx.foodListing.updateMany({
      where: {
        id: target.listingId,
        status: 'AVAILABLE',
        pickupDeadline: { gt: now },
      },
      data: {
        status: 'RESERVED',
      },
    });

    if (claimed.count === 0) {
      throw new ApiError(
        409,
        'Listing is no longer available, expired, or already claimed by another NGO'
      );
    }

    const updatedRequest = await tx.rescueRequest.update({
      where: { id: requestId },
      data: {
        status: 'ACCEPTED',
        reviewedById: user.id,
        reviewedAt: now,
      },
      include: {
        listing: true,
        ngoOrg: true,
      },
    });

    const competingPending = await tx.rescueRequest.findMany({
      where: {
        listingId: target.listingId,
        id: { not: requestId },
        status: 'PENDING',
      },
      select: { id: true, ngoOrgId: true },
    });

    if (competingPending.length > 0) {
      await tx.rescueRequest.updateMany({
        where: {
          listingId: target.listingId,
          id: { not: requestId },
          status: 'PENDING',
        },
        data: {
          status: 'REJECTED',
          reviewedById: user.id,
          reviewedAt: now,
        },
      });
    }

    await recordAuditLog(
      {
        actorId: user.id,
        action: 'RESCUE_REQUEST_ACCEPTED',
        entityType: 'RescueRequest',
        entityId: requestId,
        metadata: {
          listingId: target.listingId,
          ngoOrgId: target.ngoOrgId,
          autoRejectedCount: competingPending.length,
        },
        ipAddress,
      },
      tx
    );

    await notifyOrganizationMembers(
      target.ngoOrgId,
      {
        type: 'RESCUE_REQUEST_ACCEPTED',
        title: 'Rescue Request Accepted!',
        message: `Your rescue request for "${target.listing.title}" was accepted. Please assign a volunteer.`,
        metadata: { requestId, listingId: target.listingId },
      },
      tx
    );

    for (const other of competingPending) {
      await notifyOrganizationMembers(
        other.ngoOrgId,
        {
          type: 'RESCUE_REQUEST_REJECTED',
          title: 'Food Listing Claimed',
          message: `"${target.listing.title}" was reserved for another NGO.`,
          metadata: { requestId: other.id, listingId: target.listingId },
        },
        tx
      );
    }

    return updatedRequest;
  });

  return accepted;
}

export async function rejectRescueRequest(requestId, user, ipAddress = null) {
  const target = await prisma.rescueRequest.findUnique({
    where: { id: requestId },
    include: { listing: true },
  });

  if (!target) {
    throw new ApiError(404, 'Rescue request not found');
  }

  const membership = await prisma.organizationMember.findUnique({
    where: {
      userId_organizationId: {
        userId: user.id,
        organizationId: target.listing.donorOrgId,
      },
    },
  });
  if (!membership) {
    throw new ApiError(403, 'Forbidden: only the donor organization can reject this request');
  }

  if (target.status !== 'PENDING') {
    throw new ApiError(409, `Cannot reject request in ${target.status} status`);
  }

  const updated = await prisma.rescueRequest.update({
    where: { id: requestId },
    data: {
      status: 'REJECTED',
      reviewedById: user.id,
      reviewedAt: new Date(),
    },
  });

  await recordAuditLog({
    actorId: user.id,
    action: 'RESCUE_REQUEST_REJECTED',
    entityType: 'RescueRequest',
    entityId: requestId,
    ipAddress,
  });

  await notifyOrganizationMembers(target.ngoOrgId, {
    type: 'RESCUE_REQUEST_REJECTED',
    title: 'Rescue Request Declined',
    message: `Your request for "${target.listing.title}" was declined by the donor.`,
    metadata: { requestId, listingId: target.listingId },
  });

  return updated;
}

export async function cancelRescueRequest(requestId, user, ipAddress = null) {
  const target = await prisma.rescueRequest.findUnique({
    where: { id: requestId },
  });
  if (!target) {
    throw new ApiError(404, 'Rescue request not found');
  }

  const membership = await prisma.organizationMember.findUnique({
    where: {
      userId_organizationId: {
        userId: user.id,
        organizationId: target.ngoOrgId,
      },
    },
  });
  if (!membership) {
    throw new ApiError(403, 'Forbidden: only the requesting NGO can cancel this request');
  }

  if (target.status !== 'PENDING') {
    throw new ApiError(409, `Only PENDING requests can be cancelled (current: ${target.status})`);
  }

  const updated = await prisma.rescueRequest.update({
    where: { id: requestId },
    data: { status: 'CANCELLED' },
  });

  await recordAuditLog({
    actorId: user.id,
    action: 'RESCUE_REQUEST_CANCELLED',
    entityType: 'RescueRequest',
    entityId: requestId,
    ipAddress,
  });

  return updated;
}
