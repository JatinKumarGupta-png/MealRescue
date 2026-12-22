import prisma from '../../shared/prisma.js';

/**
 * Computes real-time platform impact strictly from completed DELIVERED records.
 */
export async function getPlatformImpactSummary() {
  const [
    deliveredAggregate,
    deliveredKgAggregate,
    categoryGroups,
    activeDonors,
    verifiedNgos,
    activeVolunteers,
    availableListingsCount,
    recentDeliveries,
  ] = await Promise.all([
    prisma.foodListing.aggregate({
      where: { status: 'DELIVERED' },
      _sum: { estimatedMeals: true },
      _count: { _all: true },
    }),
    prisma.foodListing.aggregate({
      where: { status: 'DELIVERED', unit: 'KG' },
      _sum: { quantity: true },
    }),
    prisma.foodListing.groupBy({
      by: ['category'],
      where: { status: 'DELIVERED' },
      _sum: { estimatedMeals: true },
      _count: { _all: true },
    }),
    prisma.organization.count({
      where: { type: { in: ['CANTEEN', 'RESTAURANT', 'HOSTEL'] } },
    }),
    prisma.organization.count({
      where: { type: 'NGO', verificationStatus: 'VERIFIED' },
    }),
    prisma.volunteerProfile.count({
      where: { isAvailable: true },
    }),
    prisma.foodListing.count({
      where: { status: 'AVAILABLE', pickupDeadline: { gt: new Date() } },
    }),
    prisma.foodListing.findMany({
      where: { status: 'DELIVERED' },
      take: 10,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        category: true,
        estimatedMeals: true,
        quantity: true,
        unit: true,
        updatedAt: true,
        donorOrg: { select: { name: true, city: true } },
      },
    }),
  ]);

  return {
    totalMealsRescued: deliveredAggregate._sum.estimatedMeals || 0,
    totalRescuesCompleted: deliveredAggregate._count._all || 0,
    totalKgDirectlyMeasured: deliveredKgAggregate._sum.quantity || 0,
    activeDonors,
    verifiedNgos,
    activeVolunteers,
    availableListingsCount,
    categoryBreakdown: categoryGroups.map((g) => ({
      category: g.category,
      mealsRescued: g._sum.estimatedMeals || 0,
      deliveriesCount: g._count._all || 0,
    })),
    recentDeliveries,
  };
}

export async function getMyOrganizationImpact(user) {
  const memberships = await prisma.organizationMember.findMany({
    where: { userId: user.id },
    select: { organizationId: true },
  });
  const orgIds = memberships.map((m) => m.organizationId);

  if (user.role === 'DONOR') {
    const [delivered, active] = await Promise.all([
      prisma.foodListing.aggregate({
        where: { donorOrgId: { in: orgIds }, status: 'DELIVERED' },
        _sum: { estimatedMeals: true },
        _count: { _all: true },
      }),
      prisma.foodListing.count({
        where: { donorOrgId: { in: orgIds }, status: 'AVAILABLE' },
      }),
    ]);

    return {
      role: 'DONOR',
      mealsRescued: delivered._sum.estimatedMeals || 0,
      completedDeliveries: delivered._count._all || 0,
      activeListings: active,
    };
  }

  if (user.role === 'NGO') {
    const deliveredRequests = await prisma.rescueRequest.findMany({
      where: {
        ngoOrgId: { in: orgIds },
        status: 'ACCEPTED',
        listing: { status: 'DELIVERED' },
      },
      include: { listing: { select: { estimatedMeals: true } } },
    });

    const mealsRescued = deliveredRequests.reduce(
      (sum, r) => sum + (r.listing?.estimatedMeals || 0),
      0
    );

    return {
      role: 'NGO',
      mealsRescued,
      completedDeliveries: deliveredRequests.length,
    };
  }

  if (user.role === 'VOLUNTEER') {
    const completed = await prisma.pickupAssignment.findMany({
      where: { volunteerId: user.id, status: 'DELIVERED' },
      include: { listing: { select: { estimatedMeals: true } } },
    });
    const mealsRescued = completed.reduce(
      (sum, p) => sum + (p.listing?.estimatedMeals || 0),
      0
    );
    return {
      role: 'VOLUNTEER',
      mealsRescued,
      completedDeliveries: completed.length,
    };
  }

  return getPlatformImpactSummary();
}
