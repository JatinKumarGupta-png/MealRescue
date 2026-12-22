import prisma from '../../shared/prisma.js';
import { PICKUP_TRANSITIONS } from '../../config/constants.js';
import { recordAuditLog } from '../../shared/audit.service.js';
import { createNotification, notifyOrganizationMembers } from '../../shared/notification.helper.js';
import ApiError from '../../utils/ApiError.js';

const pickupInclude = {
  listing: {
    select: {
      id: true,
      title: true,
      status: true,
      category: true,
      quantity: true,
      unit: true,
      estimatedMeals: true,
      pickupAddress: true,
      pickupDeadline: true,
      latitude: true,
      longitude: true,
      donorOrgId: true,
      donorOrg: {
        select: { id: true, name: true, type: true, address: true, city: true, contactPhone: true },
      },
    },
  },
  rescueRequest: {
    select: {
      id: true,
      status: true,
      ngoOrgId: true,
      ngoOrg: {
        select: {
          id: true,
          name: true,
          address: true,
          city: true,
          latitude: true,
          longitude: true,
          contactPhone: true,
        },
      },
    },
  },
  volunteer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      volunteerProfile: true,
    },
  },
  assignedBy: {
    select: { id: true, name: true, role: true },
  },
};

export async function assignVolunteer(user, { rescueRequestId, volunteerId }, ipAddress = null) {
  const rescueRequest = await prisma.rescueRequest.findUnique({
    where: { id: rescueRequestId },
    include: { listing: true, ngoOrg: true, pickupAssignment: true },
  });

  if (!rescueRequest) {
    throw new ApiError(404, 'Rescue request not found');
  }

  if (rescueRequest.status !== 'ACCEPTED') {
    throw new ApiError(409, 'Volunteers can only be assigned to ACCEPTED rescue requests');
  }

  if (rescueRequest.pickupAssignment) {
    throw new ApiError(409, 'A volunteer is already assigned to this rescue request');
  }

  if (user.role !== 'ADMIN') {
    const membership = await prisma.organizationMember.findFirst({
      where: {
        userId: user.id,
        organizationId: { in: [rescueRequest.ngoOrgId, rescueRequest.listing.donorOrgId] },
      },
    });
    if (!membership) {
      throw new ApiError(403, 'Forbidden: you are not authorized to assign a volunteer for this request');
    }
  }

  const volunteer = await prisma.user.findUnique({
    where: { id: volunteerId },
    include: { volunteerProfile: true },
  });
  if (!volunteer || volunteer.role !== 'VOLUNTEER' || !volunteer.isActive || volunteer.isSuspended) {
    throw new ApiError(404, 'Active volunteer not found');
  }

  const assignment = await prisma.$transaction(async (tx) => {
    const created = await tx.pickupAssignment.create({
      data: {
        rescueRequestId,
        listingId: rescueRequest.listingId,
        volunteerId,
        assignedById: user.id,
        status: 'ASSIGNED',
      },
      include: pickupInclude,
    });

    await recordAuditLog(
      {
        actorId: user.id,
        action: 'PICKUP_VOLUNTEER_ASSIGNED',
        entityType: 'PickupAssignment',
        entityId: created.id,
        metadata: { rescueRequestId, volunteerId, listingId: rescueRequest.listingId },
        ipAddress,
      },
      tx
    );

    await createNotification(
      {
        userId: volunteerId,
        type: 'PICKUP_ASSIGNED',
        title: 'New Pickup Task Assigned',
        message: `Pick up "${rescueRequest.listing.title}" from ${rescueRequest.listing.pickupAddress} for ${rescueRequest.ngoOrg.name}.`,
        metadata: { pickupId: created.id, listingId: rescueRequest.listingId },
      },
      tx
    );

    return created;
  });

  return assignment;
}

export async function listPickups(user) {
  let where = {};

  if (user.role === 'VOLUNTEER') {
    where = { volunteerId: user.id };
  } else if (user.role === 'NGO' || user.role === 'DONOR') {
    const memberships = await prisma.organizationMember.findMany({
      where: { userId: user.id },
      select: { organizationId: true },
    });
    const orgIds = memberships.map((m) => m.organizationId);
    where =
      user.role === 'NGO'
        ? { rescueRequest: { ngoOrgId: { in: orgIds } } }
        : { listing: { donorOrgId: { in: orgIds } } };
  }

  return prisma.pickupAssignment.findMany({
    where,
    include: pickupInclude,
    orderBy: { createdAt: 'desc' },
  });
}

export async function getPickupById(id, user) {
  const assignment = await prisma.pickupAssignment.findUnique({
    where: { id },
    include: pickupInclude,
  });

  if (!assignment) {
    throw new ApiError(404, 'Pickup assignment not found');
  }

  if (user.role === 'ADMIN') return assignment;
  if (user.role === 'VOLUNTEER' && assignment.volunteerId === user.id) return assignment;

  const membership = await prisma.organizationMember.findFirst({
    where: {
      userId: user.id,
      organizationId: {
        in: [assignment.listing.donorOrgId, assignment.rescueRequest.ngoOrgId],
      },
    },
  });
  if (!membership) {
    throw new ApiError(403, 'Forbidden: you cannot access this pickup assignment');
  }

  return assignment;
}

export async function acknowledgePickup(id, user) {
  const assignment = await prisma.pickupAssignment.findUnique({ where: { id } });
  if (!assignment) {
    throw new ApiError(404, 'Pickup assignment not found');
  }

  if (assignment.volunteerId !== user.id) {
    throw new ApiError(403, 'Forbidden: only the assigned volunteer can acknowledge this pickup');
  }

  if (assignment.status !== 'ASSIGNED') {
    throw new ApiError(409, `Cannot acknowledge pickup in ${assignment.status} status`);
  }

  return prisma.pickupAssignment.update({
    where: { id },
    data: { acknowledgedAt: assignment.acknowledgedAt || new Date() },
    include: pickupInclude,
  });
}

export async function updatePickupStatus(
  id,
  user,
  { status, failureReason, deliveryNotes },
  ipAddress = null
) {
  const assignment = await prisma.pickupAssignment.findUnique({
    where: { id },
    include: {
      listing: true,
      rescueRequest: { include: { ngoOrg: true } },
    },
  });

  if (!assignment) {
    throw new ApiError(404, 'Pickup assignment not found');
  }

  const allowedNext = PICKUP_TRANSITIONS[assignment.status] || [];
  if (!allowedNext.includes(status)) {
    throw new ApiError(
      400,
      `Invalid pickup status transition from ${assignment.status} to ${status}`
    );
  }

  if (status === 'CANCELLED') {
    if (user.role !== 'ADMIN') {
      const membership = await prisma.organizationMember.findFirst({
        where: {
          userId: user.id,
          organizationId: {
            in: [assignment.listing.donorOrgId, assignment.rescueRequest.ngoOrgId],
          },
        },
      });
      if (!membership) {
        throw new ApiError(403, 'Forbidden: not authorized to cancel this pickup');
      }
    }
  } else if (assignment.volunteerId !== user.id) {
    throw new ApiError(403, 'Forbidden: only the assigned volunteer can update pickup progress');
  }

  if (status === 'FAILED' && (!failureReason || failureReason.trim().length < 3)) {
    throw new ApiError(422, 'failureReason is required when reporting a failed pickup/delivery');
  }

  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    if (status === 'PICKED_UP') {
      await tx.foodListing.update({
        where: { id: assignment.listingId },
        data: { status: 'PICKED_UP' },
      });
    } else if (status === 'DELIVERED') {
      await tx.foodListing.update({
        where: { id: assignment.listingId },
        data: { status: 'DELIVERED' },
      });
    }

    const nextPickupData = {
      status,
      ...(status === 'PICKED_UP'
        ? { pickedUpAt: now, acknowledgedAt: assignment.acknowledgedAt || now }
        : {}),
      ...(status === 'DELIVERED'
        ? { deliveredAt: now, deliveryNotes: deliveryNotes || null }
        : {}),
      ...(status === 'FAILED' ? { failureReason: failureReason.trim() } : {}),
    };

    const updatedAssignment = await tx.pickupAssignment.update({
      where: { id },
      data: nextPickupData,
      include: pickupInclude,
    });

    await recordAuditLog(
      {
        actorId: user.id,
        action: `PICKUP_${status}`,
        entityType: 'PickupAssignment',
        entityId: id,
        metadata: {
          listingId: assignment.listingId,
          failureReason: failureReason || null,
        },
        ipAddress,
      },
      tx
    );

    const notificationTitle =
      status === 'PICKED_UP'
        ? 'Food Picked Up'
        : status === 'DELIVERED'
        ? 'Food Delivered Successfully!'
        : status === 'FAILED'
        ? 'Pickup/Delivery Failed'
        : 'Pickup Cancelled';

    const notificationMsg =
      status === 'FAILED'
        ? `Delivery issue for "${assignment.listing.title}": ${failureReason}`
        : `"${assignment.listing.title}" status updated to ${status}.`;

    await notifyOrganizationMembers(
      assignment.listing.donorOrgId,
      {
        type: `PICKUP_${status}`,
        title: notificationTitle,
        message: notificationMsg,
        metadata: { pickupId: id, listingId: assignment.listingId },
      },
      tx
    );

    await notifyOrganizationMembers(
      assignment.rescueRequest.ngoOrgId,
      {
        type: `PICKUP_${status}`,
        title: notificationTitle,
        message: notificationMsg,
        metadata: { pickupId: id, listingId: assignment.listingId },
      },
      tx
    );

    return updatedAssignment;
  });

  return updated;
}
