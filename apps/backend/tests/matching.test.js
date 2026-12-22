import { describe, it, expect } from 'vitest';
import { scoreListingNgoMatch } from '../src/modules/matching/matching.service.js';

describe('Phase 8 Smart Matching Engine (Unit Tests)', () => {
  const baseListing = {
    latitude: 23.2167,
    longitude: 77.4086,
    estimatedMeals: 60,
    pickupDeadline: new Date(Date.now() + 3 * 60 * 60 * 1000),
  };

  it('excludes unverified or unavailable NGOs', () => {
    const unverified = {
      type: 'NGO',
      verificationStatus: 'PENDING',
      isAvailable: true,
      latitude: 23.2167,
      longitude: 77.4086,
      capacityMeals: 200,
    };
    const res = scoreListingNgoMatch(baseListing, unverified);
    expect(res.eligible).toBe(false);
    expect(res.score).toBe(0);
  });

  it('scores closer + higher-capacity verified NGO higher with transparent reasons', () => {
    const nearNgo = {
      type: 'NGO',
      verificationStatus: 'VERIFIED',
      isAvailable: true,
      latitude: 23.219,
      longitude: 77.411,
      capacityMeals: 150,
    };

    const farLowCapNgo = {
      type: 'NGO',
      verificationStatus: 'VERIFIED',
      isAvailable: true,
      latitude: 23.45,
      longitude: 77.65,
      capacityMeals: 30,
    };

    const nearMatch = scoreListingNgoMatch(baseListing, nearNgo);
    const farMatch = scoreListingNgoMatch(baseListing, farLowCapNgo);

    expect(nearMatch.eligible).toBe(true);
    expect(nearMatch.score).toBeGreaterThan(farMatch.score);
    expect(nearMatch.reasons.some((r) => r.includes('km away'))).toBe(true);
    expect(nearMatch.reasons.some((r) => r.includes('Capacity'))).toBe(true);
    expect(nearMatch.reasons.some((r) => r.includes('Verified NGO currently available'))).toBe(true);
  });
});
