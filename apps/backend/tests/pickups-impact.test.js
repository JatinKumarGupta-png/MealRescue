import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/shared/prisma.js';
import { seedDatabase } from '../prisma/seed.js';

const CSRF = { 'X-Requested-With': 'MealRescue' };

describe('Phase 9 Pickup Lifecycle, Notifications & Real-Data Impact API', () => {
  let createdListingId = null;

  beforeAll(async () => {
    await seedDatabase(prisma);
  });

  afterAll(async () => {
    if (createdListingId) {
      await prisma.foodListing.deleteMany({ where: { id: createdListingId } });
    }
    await prisma.$disconnect();
  });

  it('completes end-to-end pickup -> delivery and dynamically updates real Impact Analytics', async () => {
    const beforeImpactRes = await request(app).get('/api/v1/impact/summary');
    expect(beforeImpactRes.status).toBe(200);
    const beforeMeals = beforeImpactRes.body.data.impact.totalMealsRescued;
    const beforeCompleted = beforeImpactRes.body.data.impact.totalRescuesCompleted;

    const donorAgent = request.agent(app);
    await donorAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'canteen@manit.ac.in',
      password: 'MealRescue@2026',
    });

    const listingRes = await donorAgent
      .post('/api/v1/listings')
      .set(CSRF)
      .send({
        title: 'Impact Verification Meal Pack',
        category: 'COOKED_MEALS',
        quantity: 25,
        unit: 'KG',
        estimatedMeals: 65,
        preparedAt: new Date().toISOString(),
        pickupDeadline: new Date(Date.now() + 5 * 3600_000).toISOString(),
        storageInstructions: 'Keep warm',
        donorConfirmedSafety: true,
        pickupAddress: 'MANIT Central Canteen, Bhopal',
        latitude: 23.2167,
        longitude: 77.4086,
      });
    expect(listingRes.status).toBe(201);
    createdListingId = listingRes.body.data.listing.id;

    const ngoAgent = request.agent(app);
    await ngoAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'coordinator@annadaanbhopal.org',
      password: 'MealRescue@2026',
    });

    const reqRes = await ngoAgent.post('/api/v1/requests').set(CSRF).send({
      listingId: createdListingId,
      note: 'Assigning volunteer right away',
    });
    expect(reqRes.status).toBe(201);
    const reqId = reqRes.body.data.request.id;

    const acceptRes = await donorAgent.patch(`/api/v1/requests/${reqId}/accept`).set(CSRF);
    expect(acceptRes.status).toBe(200);

    const volunteer = await prisma.user.findUnique({
      where: { email: 'rohan.volunteer@mealrescue.org' },
    });

    const assignRes = await ngoAgent.post('/api/v1/pickups').set(CSRF).send({
      rescueRequestId: reqId,
      volunteerId: volunteer.id,
    });
    expect(assignRes.status).toBe(201);
    const pickupId = assignRes.body.data.pickup.id;

    const volAgent = request.agent(app);
    await volAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'rohan.volunteer@mealrescue.org',
      password: 'MealRescue@2026',
    });

    // Volunteer notification check & mark read
    const notifRes = await volAgent.get('/api/v1/notifications');
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.unreadCount).toBeGreaterThanOrEqual(1);
    const firstNotifId = notifRes.body.data.notifications[0].id;
    const readRes = await volAgent.patch(`/api/v1/notifications/${firstNotifId}/read`).set(CSRF);
    expect(readRes.status).toBe(200);
    expect(readRes.body.data.notification.isRead).toBe(true);

    // Invalid direct jump ASSIGNED -> DELIVERED must fail
    const invalidJump = await volAgent
      .patch(`/api/v1/pickups/${pickupId}/status`)
      .set(CSRF)
      .send({ status: 'DELIVERED' });
    expect(invalidJump.status).toBe(400);

    // Acknowledge -> PICKED_UP -> DELIVERED
    const ackRes = await volAgent.patch(`/api/v1/pickups/${pickupId}/acknowledge`).set(CSRF);
    expect(ackRes.status).toBe(200);

    const pickedRes = await volAgent
      .patch(`/api/v1/pickups/${pickupId}/status`)
      .set(CSRF)
      .send({ status: 'PICKED_UP' });
    expect(pickedRes.status).toBe(200);
    expect(pickedRes.body.data.pickup.listing.status).toBe('PICKED_UP');

    const deliveredRes = await volAgent
      .patch(`/api/v1/pickups/${pickupId}/status`)
      .set(CSRF)
      .send({ status: 'DELIVERED', deliveryNotes: 'Handed over at Arera shelter' });
    expect(deliveredRes.status).toBe(200);
    expect(deliveredRes.body.data.pickup.status).toBe('DELIVERED');
    expect(deliveredRes.body.data.pickup.listing.status).toBe('DELIVERED');

    // Dynamic impact recalculation check
    const afterImpactRes = await request(app).get('/api/v1/impact/summary');
    expect(afterImpactRes.status).toBe(200);
    expect(afterImpactRes.body.data.impact.totalMealsRescued).toBe(beforeMeals + 65);
    expect(afterImpactRes.body.data.impact.totalRescuesCompleted).toBe(beforeCompleted + 1);
  });
});
