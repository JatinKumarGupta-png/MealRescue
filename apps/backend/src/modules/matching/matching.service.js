import prisma from '../../shared/prisma.js';
import { expireOverdueListings } from '../../shared/expirationCron.js';
import { calculateHaversineKm } from '../../utils/haversine.js';
import ApiError from '../../utils/ApiError.js';

function formatRemainingDuration(mins) {
  if (mins <= 0) return 'Deadline passed';
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours > 0 && rem > 0) return `${hours}h ${rem}m remaining before pickup deadline`;
  if (hours > 0) return `${hours}h remaining before pickup deadline`;
  return `${rem}m remaining before pickup deadline`;
}

/**
 * Deterministic rule-based Smart Matching scorer (0–100).
 * Evaluates verified + available NGOs against a food listing.
 */
export function scoreListingNgoMatch(listing, ngoOrg, now = new Date()) {
  if (!ngoOrg || ngoOrg.type !== 'NGO' || ngoOrg.verificationStatus !== 'VERIFIED' || !ngoOrg.isAvailable) {
    return {
      eligible: false,
      score: 0,
      distanceKm: null,
      estimatedTravelMins: null,
      reasons: ['NGO is not verified or currently unavailable'],
    };
  }

  const reasons = [];
  const distanceKm = calculateHaversineKm(
    listing.latitude,
    listing.longitude,
    ngoOrg.latitude,
    ngoOrg.longitude
  );

  // 1. Distance score (0–40)
  let distanceScore = 2;
  if (distanceKm !== null) {
    if (distanceKm <= 2) distanceScore = 40;
    else if (distanceKm <= 5) distanceScore = 34;
    else if (distanceKm <= 10) distanceScore = 26;
    else if (distanceKm <= 20) distanceScore = 16;
    else if (distanceKm <= 40) distanceScore = 8;
    reasons.push(`${distanceKm} km away`);
  }

  // 2. Capacity vs estimatedMeals (0–35)
  const capacity = ngoOrg.capacityMeals || 0;
  const meals = listing.estimatedMeals || 0;
  let capacityScore = 8;
  if (capacity >= meals && meals > 0) {
    capacityScore = 35;
    reasons.push(`Capacity (${capacity} meals) easily handles ${meals} meals`);
  } else if (capacity >= meals * 0.7 && meals > 0) {
    capacityScore = 22;
    reasons.push(`Capacity (${capacity} meals) covers most of ${meals} meals`);
  } else {
    reasons.push(`Capacity (${capacity} meals) is smaller than ${meals} meals`);
  }

  // 3. Pickup deadline feasibility (0–25)
  const remainingMins = Math.max(
    0,
    Math.round((new Date(listing.pickupDeadline).getTime() - now.getTime()) / 60000)
  );
  const estimatedTravelMins = Math.max(10, Math.round((distanceKm ?? 5) * 2.5 + 15));
  let deadlineScore = 0;

  if (remainingMins >= estimatedTravelMins + 60) {
    deadlineScore = 25;
  } else if (remainingMins >= estimatedTravelMins + 20) {
    deadlineScore = 18;
  } else if (remainingMins >= estimatedTravelMins) {
    deadlineScore = 10;
  } else if (remainingMins > 0) {
    deadlineScore = 2;
  }

  reasons.push(formatRemainingDuration(remainingMins));
  reasons.push('Verified NGO currently available');

  const score = Math.min(100, Math.max(0, distanceScore + capacityScore + deadlineScore));

  return {
    eligible: remainingMins > 0,
    score,
    distanceKm,
    estimatedTravelMins,
    reasons,
  };
}

export async function getRecommendedNgosForListing(listingId) {
  await expireOverdueListings();

  const listing = await prisma.foodListing.findUnique({ where: { id: listingId } });
  if (!listing) {
    throw new ApiError(404, 'Food listing not found');
  }

  const eligibleNgos = await prisma.organization.findMany({
    where: {
      type: 'NGO',
      verificationStatus: 'VERIFIED',
      isAvailable: true,
    },
  });

  const now = new Date();
  return eligibleNgos
    .map((ngo) => {
      const result = scoreListingNgoMatch(listing, ngo, now);
      return {
        organization: {
          id: ngo.id,
          name: ngo.name,
          city: ngo.city,
          address: ngo.address,
          capacityMeals: ngo.capacityMeals,
          latitude: ngo.latitude,
          longitude: ngo.longitude,
        },
        ...result,
      };
    })
    .filter((item) => item.eligible)
    .sort((a, b) => b.score - a.score);
}

export async function getRecommendedListingsForNgo(userId) {
  await expireOverdueListings();

  const membership = await prisma.organizationMember.findFirst({
    where: {
      userId,
      organization: { type: 'NGO' },
    },
    include: { organization: true },
  });

  if (!membership) {
    throw new ApiError(400, 'Please create your NGO organization profile first');
  }

  const ngoOrg = membership.organization;
  if (ngoOrg.verificationStatus !== 'VERIFIED') {
    throw new ApiError(403, 'NGO must be verified to receive smart food recommendations');
  }

  const listings = await prisma.foodListing.findMany({
    where: {
      status: 'AVAILABLE',
      pickupDeadline: { gt: new Date() },
    },
    include: {
      donorOrg: {
        select: { id: true, name: true, type: true, city: true, address: true },
      },
      images: { orderBy: { sortOrder: 'asc' } },
    },
  });

  const now = new Date();
  return listings
    .map((listing) => {
      const result = scoreListingNgoMatch(listing, ngoOrg, now);
      return {
        listing,
        ...result,
      };
    })
    .filter((item) => item.eligible)
    .sort((a, b) => b.score - a.score);
}
