import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/shared/prisma.js';
import { seedDatabase } from '../prisma/seed.js';

const CSRF = { 'X-Requested-With': 'MealRescue' };

describe('Phase 7 Food Listings, Safety, Image Upload & Expiration API', () => {
  const createdIds = [];

  beforeAll(async () => {
    await seedDatabase(prisma);
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await prisma.foodListing.deleteMany({ where: { id: { in: createdIds } } });
    }
    await prisma.$disconnect();
  });

  it('requires donorConfirmedSafety=true and future pickupDeadline when creating listing', async () => {
    const donorAgent = request.agent(app);
    await donorAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'canteen@manit.ac.in',
      password: 'MealRescue@2026',
    });

    const noSafetyRes = await donorAgent
      .post('/api/v1/listings')
      .set(CSRF)
      .field('title', 'Unsafe Batch')
      .field('category', 'COOKED_MEALS')
      .field('quantity', '10')
      .field('unit', 'KG')
      .field('estimatedMeals', '25')
      .field('preparedAt', new Date().toISOString())
      .field('pickupDeadline', new Date(Date.now() + 3600_000).toISOString())
      .field('storageInstructions', 'Keep warm')
      .field('donorConfirmedSafety', 'false')
      .field('pickupAddress', 'MANIT Bhopal')
      .field('latitude', '23.2167')
      .field('longitude', '77.4086');

    expect(noSafetyRes.status).toBe(422);

    const pastDeadlineRes = await donorAgent
      .post('/api/v1/listings')
      .set(CSRF)
      .field('title', 'Expired Batch')
      .field('category', 'COOKED_MEALS')
      .field('quantity', '10')
      .field('unit', 'KG')
      .field('estimatedMeals', '25')
      .field('preparedAt', new Date(Date.now() - 7200_000).toISOString())
      .field('pickupDeadline', new Date(Date.now() - 3600_000).toISOString())
      .field('storageInstructions', 'Keep warm')
      .field('donorConfirmedSafety', 'true')
      .field('pickupAddress', 'MANIT Bhopal')
      .field('latitude', '23.2167')
      .field('longitude', '77.4086');

    expect(pastDeadlineRes.status).toBe(422);
  });

  it('creates listing with valid PNG image, allows NGO safety report, and Admin resolves it', async () => {
    const donorAgent = request.agent(app);
    await donorAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'canteen@manit.ac.in',
      password: 'MealRescue@2026',
    });

    const createRes = await donorAgent
      .post('/api/v1/listings')
      .set(CSRF)
      .field('title', 'Evening Poha & Jalebi Surplus')
      .field('category', 'COOKED_MEALS')
      .field('quantity', '15')
      .field('unit', 'KG')
      .field('estimatedMeals', '40')
      .field('preparedAt', new Date().toISOString())
      .field('pickupDeadline', new Date(Date.now() + 4 * 3600_000).toISOString())
      .field('storageInstructions', 'Keep covered in food-grade containers')
      .field('allergenInfo', 'Contains peanuts')
      .field('donorConfirmedSafety', 'true')
      .field('pickupAddress', 'MANIT Central Canteen, Bhopal')
      .field('latitude', '23.2167')
      .field('longitude', '77.4086')
      .attach('images', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), {
        filename: 'poha.png',
        contentType: 'image/png',
      });

    expect(createRes.status).toBe(201);
    const listingId = createRes.body.data.listing.id;
    createdIds.push(listingId);
    expect(createRes.body.data.listing.images.length).toBe(1);
    expect(createRes.body.data.listing.images[0].imageUrl).toMatch(/^\/uploads\/food-images\//);

    // Search & filter
    const searchRes = await request(app).get('/api/v1/listings?search=Poha&minMeals=30');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.listings.some((l) => l.id === listingId)).toBe(true);

    // Report food safety concern
    const ngoAgent = request.agent(app);
    await ngoAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'coordinator@annadaanbhopal.org',
      password: 'MealRescue@2026',
    });

    const reportRes = await ngoAgent
      .post(`/api/v1/listings/${listingId}/safety-reports`)
      .set(CSRF)
      .send({ reason: 'Container seal looked loose', details: 'Needs inspection before pickup' });

    expect(reportRes.status).toBe(201);
    const reportId = reportRes.body.data.report.id;

    // Admin resolves safety report
    const adminAgent = request.agent(app);
    await adminAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'admin@mealrescue.org',
      password: 'MealRescue@2026',
    });

    const resolveRes = await adminAgent
      .patch(`/api/v1/admin/safety-reports/${reportId}`)
      .set(CSRF)
      .send({ status: 'RESOLVED', resolutionNote: 'Donor repacked into sealed containers' });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.report.status).toBe('RESOLVED');
  });

  it('lazily expires overdue AVAILABLE listings on read', async () => {
    const donorOrg = await prisma.organization.findFirst({ where: { type: 'CANTEEN' } });
    const donorUser = await prisma.user.findUnique({ where: { email: 'canteen@manit.ac.in' } });

    const overdue = await prisma.foodListing.create({
      data: {
        donorOrgId: donorOrg.id,
        createdById: donorUser.id,
        title: 'Overdue Listing Should Auto Expire',
        category: 'BAKERY',
        quantity: 5,
        unit: 'BOXES',
        estimatedMeals: 15,
        preparedAt: new Date(Date.now() - 5 * 3600_000),
        pickupDeadline: new Date(Date.now() - 60_000),
        storageInstructions: 'Dry storage',
        donorConfirmedSafety: true,
        pickupAddress: 'MANIT Bhopal',
        latitude: 23.2167,
        longitude: 77.4086,
        status: 'AVAILABLE',
      },
    });
    createdIds.push(overdue.id);

    const detailRes = await request(app).get(`/api/v1/listings/${overdue.id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.listing.status).toBe('EXPIRED');
  });
});
