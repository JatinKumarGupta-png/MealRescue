import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/shared/prisma.js';
import { seedDatabase } from '../prisma/seed.js';

const CSRF = { 'X-Requested-With': 'MealRescue' };

describe('Phase 8 Smart Matching & Atomic Rescue Requests API', () => {
  let testListingId = null;

  beforeAll(async () => {
    await seedDatabase(prisma);
  });

  afterAll(async () => {
    if (testListingId) {
      await prisma.foodListing.deleteMany({ where: { id: testListingId } });
    }
    await prisma.$disconnect();
  });

  it('forbids PENDING NGO from submitting rescue requests (403)', async () => {
    const pendingNgo = request.agent(app);
    await pendingNgo.post('/api/v1/auth/login').set(CSRF).send({
      email: 'intake@nayasavera.org',
      password: 'MealRescue@2026',
    });

    const listing = await prisma.foodListing.findFirst({ where: { status: 'AVAILABLE' } });
    const res = await pendingNgo.post('/api/v1/requests').set(CSRF).send({
      listingId: listing.id,
      note: 'Should be blocked',
    });

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/VERIFIED/i);
  });

  it('prevents duplicate PENDING request from same NGO and handles concurrent Promise.all claim atomically (1 x 200, 1 x 409)', async () => {
    const donorAgent = request.agent(app);
    await donorAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'canteen@manit.ac.in',
      password: 'MealRescue@2026',
    });

    const listingRes = await donorAgent
      .post('/api/v1/listings')
      .set(CSRF)
      .send({
        title: 'Concurrency Test Biryani Batch',
        category: 'COOKED_MEALS',
        quantity: 20,
        unit: 'KG',
        estimatedMeals: 50,
        preparedAt: new Date().toISOString(),
        pickupDeadline: new Date(Date.now() + 4 * 3600_000).toISOString(),
        storageInstructions: 'Insulated containers',
        donorConfirmedSafety: true,
        pickupAddress: 'MANIT Central Canteen, Bhopal',
        latitude: 23.2167,
        longitude: 77.4086,
      });

    expect(listingRes.status).toBe(201);
    testListingId = listingRes.body.data.listing.id;

    // Smart matching recommendations for donor listing
    const matchRes = await donorAgent.get(`/api/v1/matching/listings/${testListingId}/ngos`);
    expect(matchRes.status).toBe(200);
    expect(matchRes.body.data.recommendations.length).toBeGreaterThanOrEqual(2);

    const ngo1 = request.agent(app);
    await ngo1.post('/api/v1/auth/login').set(CSRF).send({
      email: 'coordinator@annadaanbhopal.org',
      password: 'MealRescue@2026',
    });

    const ngo2 = request.agent(app);
    await ngo2.post('/api/v1/auth/login').set(CSRF).send({
      email: 'ops@hopeservebhopal.org',
      password: 'MealRescue@2026',
    });

    // NGO 1 smart recommendations endpoint
    const ngoRecRes = await ngo1.get('/api/v1/matching/ngos/recommended-listings');
    expect(ngoRecRes.status).toBe(200);
    expect(ngoRecRes.body.data.recommendations.some((r) => r.listing.id === testListingId)).toBe(true);

    // NGO 1 submits request
    const req1Res = await ngo1.post('/api/v1/requests').set(CSRF).send({
      listingId: testListingId,
      note: 'NGO 1 ready for pickup',
    });
    expect(req1Res.status).toBe(201);
    expect(req1Res.body.data.request.matchScore).toBeGreaterThan(0);

    // Duplicate PENDING request from NGO 1 returns 409
    const dupRes = await ngo1.post('/api/v1/requests').set(CSRF).send({
      listingId: testListingId,
      note: 'Duplicate attempt',
    });
    expect(dupRes.status).toBe(409);

    // NGO 2 submits competing request
    const req2Res = await ngo2.post('/api/v1/requests').set(CSRF).send({
      listingId: testListingId,
      note: 'NGO 2 ready for pickup',
    });
    expect(req2Res.status).toBe(201);

    const req1Id = req1Res.body.data.request.id;
    const req2Id = req2Res.body.data.request.id;

    // Concurrent acceptance race condition test
    const [accept1, accept2] = await Promise.all([
      donorAgent.patch(`/api/v1/requests/${req1Id}/accept`).set(CSRF),
      donorAgent.patch(`/api/v1/requests/${req2Id}/accept`).set(CSRF),
    ]);

    const statuses = [accept1.status, accept2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const updatedListing = await prisma.foodListing.findUnique({ where: { id: testListingId } });
    expect(updatedListing.status).toBe('RESERVED');

    const finalReqs = await prisma.rescueRequest.findMany({
      where: { id: { in: [req1Id, req2Id] } },
    });
    const reqStatuses = finalReqs.map((r) => r.status).sort();
    expect(reqStatuses).toEqual(['ACCEPTED', 'REJECTED']);
  });
});
