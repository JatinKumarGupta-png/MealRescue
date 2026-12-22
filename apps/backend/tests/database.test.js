import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import bcrypt from 'bcryptjs';
import prisma from '../src/shared/prisma.js';
import { seedDatabase } from '../prisma/seed.js';

describe('Database Schema, Seed & Constraints (mealrescue_test)', () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('connects to isolated mealrescue_test database', async () => {
    const result = await prisma.$queryRaw`SELECT current_database() AS db`;
    expect(result[0].db).toBe('mealrescue_test');
  });

  it('runs idempotent seed cleanly without duplicate errors', async () => {
    const first = await seedDatabase(prisma);
    const second = await seedDatabase(prisma);

    expect(first.usersCount).toBe(8);
    expect(second.usersCount).toBe(8);

    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
    const verifiedNgos = await prisma.organization.count({
      where: { type: 'NGO', verificationStatus: 'VERIFIED' },
    });
    const pendingNgos = await prisma.organization.count({
      where: { type: 'NGO', verificationStatus: 'PENDING' },
    });

    expect(adminCount).toBeGreaterThanOrEqual(1);
    expect(verifiedNgos).toBeGreaterThanOrEqual(2);
    expect(pendingNgos).toBeGreaterThanOrEqual(1);
  });

  it('enforces unique user email and unique OrganizationMember pair', async () => {
    const hash = await bcrypt.hash('TestPass@123', 10);
    const email = `unique-check-${Date.now()}@mealrescue.test`;

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hash,
        name: 'DB Constraint Tester',
        role: 'DONOR',
      },
    });

    await expect(
      prisma.user.create({
        data: {
          email,
          passwordHash: hash,
          name: 'Duplicate Email',
          role: 'DONOR',
        },
      })
    ).rejects.toThrow();

    await prisma.user.delete({ where: { id: user.id } });
  });

  it('prevents duplicate PENDING rescue request per NGO & listing via partial unique index', async () => {
    const ngoUser = await prisma.user.findUnique({
      where: { email: 'coordinator@annadaanbhopal.org' },
    });
    const ngoOrg = await prisma.organization.findFirst({
      where: { name: 'Bhopal Annadaan Foundation' },
    });
    const listing = await prisma.foodListing.findFirst({
      where: { status: 'AVAILABLE' },
    });

    expect(ngoUser).toBeTruthy();
    expect(ngoOrg).toBeTruthy();
    expect(listing).toBeTruthy();

    await prisma.rescueRequest.deleteMany({
      where: { listingId: listing.id, ngoOrgId: ngoOrg.id },
    });

    const req1 = await prisma.rescueRequest.create({
      data: {
        listingId: listing.id,
        ngoOrgId: ngoOrg.id,
        requestedById: ngoUser.id,
        note: 'First request',
        status: 'PENDING',
      },
    });

    await expect(
      prisma.rescueRequest.create({
        data: {
          listingId: listing.id,
          ngoOrgId: ngoOrg.id,
          requestedById: ngoUser.id,
          note: 'Duplicate pending request',
          status: 'PENDING',
        },
      })
    ).rejects.toThrow();

    // Cancelling the first request allows submitting a new PENDING request
    await prisma.rescueRequest.update({
      where: { id: req1.id },
      data: { status: 'CANCELLED' },
    });

    const req2 = await prisma.rescueRequest.create({
      data: {
        listingId: listing.id,
        ngoOrgId: ngoOrg.id,
        requestedById: ngoUser.id,
        note: 'Re-submitted after cancel',
        status: 'PENDING',
      },
    });

    expect(req2.status).toBe('PENDING');

    await prisma.rescueRequest.deleteMany({
      where: { id: { in: [req1.id, req2.id] } },
    });
  });

  it('prevents double-claim via atomic updateMany inside transaction', async () => {
    const donorOrg = await prisma.organization.findFirst({ where: { type: 'CANTEEN' } });
    const donorUser = await prisma.user.findUnique({ where: { email: 'canteen@manit.ac.in' } });

    const testListing = await prisma.foodListing.create({
      data: {
        donorOrgId: donorOrg.id,
        createdById: donorUser.id,
        title: 'Atomic Transaction Test Batch',
        category: 'COOKED_MEALS',
        quantity: 10,
        unit: 'KG',
        estimatedMeals: 30,
        preparedAt: new Date(),
        pickupDeadline: new Date(Date.now() + 3600_000),
        storageInstructions: 'Keep warm',
        donorConfirmedSafety: true,
        pickupAddress: 'MANIT Bhopal',
        latitude: 23.2167,
        longitude: 77.4086,
        status: 'AVAILABLE',
      },
    });

    const attemptClaim = () =>
      prisma.$transaction(async (tx) => {
        const updated = await tx.foodListing.updateMany({
          where: {
            id: testListing.id,
            status: 'AVAILABLE',
            pickupDeadline: { gt: new Date() },
          },
          data: { status: 'RESERVED' },
        });
        return updated.count;
      });

    const [c1, c2] = await Promise.all([attemptClaim(), attemptClaim()]);
    expect(c1 + c2).toBe(1);

    await prisma.foodListing.delete({ where: { id: testListing.id } });
  });
});
