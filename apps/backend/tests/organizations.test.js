import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/shared/prisma.js';
import { seedDatabase } from '../prisma/seed.js';

const CSRF = { 'X-Requested-With': 'MealRescue' };

describe('Phase 6 Organization, Verification, Org-Ownership & Volunteer API', () => {
  let createdOrgId = null;
  const newNgoEmail = `ngo-phase6-${Date.now()}@mealrescue.test`;

  beforeAll(async () => {
    await seedDatabase(prisma);
  });

  afterAll(async () => {
    if (createdOrgId) {
      await prisma.organization.deleteMany({ where: { id: createdOrgId } });
    }
    await prisma.user.deleteMany({ where: { email: newNgoEmail } });
    await prisma.$disconnect();
  });

  it('NGO creates org (PENDING), uploads valid verification PDF, and Admin verifies it with AuditLog', async () => {
    const ngoAgent = request.agent(app);
    await ngoAgent.post('/api/v1/auth/register').set(CSRF).send({
      email: newNgoEmail,
      password: 'Password@123',
      name: 'New NGO Lead',
      role: 'NGO',
    });

    const orgRes = await ngoAgent.post('/api/v1/organizations').set(CSRF).send({
      name: 'Bhopal Care Trust',
      type: 'NGO',
      address: 'Shahpura Sector A, Bhopal',
      city: 'Bhopal',
      latitude: 23.2005,
      longitude: 77.4256,
      contactPhone: '+91-755-2420000',
      capacityMeals: 90,
    });

    expect(orgRes.status).toBe(201);
    expect(orgRes.body.data.organization.verificationStatus).toBe('PENDING');
    createdOrgId = orgRes.body.data.organization.id;

    // Reject unsupported upload MIME type (.txt)
    const badUpload = await ngoAgent
      .post(`/api/v1/organizations/${createdOrgId}/verification-doc`)
      .set(CSRF)
      .attach('document', Buffer.from('not a pdf'), {
        filename: 'bad.txt',
        contentType: 'text/plain',
      });
    expect(badUpload.status).toBe(400);

    // Accept valid PDF upload
    const pdfUpload = await ngoAgent
      .post(`/api/v1/organizations/${createdOrgId}/verification-doc`)
      .set(CSRF)
      .attach('document', Buffer.from('%PDF-1.4 sample verification doc'), {
        filename: 'trust-reg.pdf',
        contentType: 'application/pdf',
      });
    expect(pdfUpload.status).toBe(200);
    expect(pdfUpload.body.data.organization.verificationDocUrl).toMatch(/^\/uploads\/verification-docs\//);

    // Non-member donor cannot modify this NGO org (403)
    const donorAgent = request.agent(app);
    await donorAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'canteen@manit.ac.in',
      password: 'MealRescue@2026',
    });
    const forbiddenUpdate = await donorAgent
      .patch(`/api/v1/organizations/${createdOrgId}`)
      .set(CSRF)
      .send({ name: 'Hijacked NGO' });
    expect(forbiddenUpdate.status).toBe(403);

    // Admin verifies NGO
    const adminAgent = request.agent(app);
    await adminAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'admin@mealrescue.org',
      password: 'MealRescue@2026',
    });

    const verifyRes = await adminAgent
      .patch(`/api/v1/admin/organizations/${createdOrgId}/verify`)
      .set(CSRF)
      .send({ status: 'VERIFIED', note: 'Registration certificate verified' });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.organization.verificationStatus).toBe('VERIFIED');

    const audit = await prisma.auditLog.findFirst({
      where: { entityId: createdOrgId, action: 'ORGANIZATION_VERIFIED' },
    });
    expect(audit).toBeTruthy();
  });

  it('Volunteer updates VolunteerProfile and Donor/NGO can list available volunteers', async () => {
    const volAgent = request.agent(app);
    await volAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'rohan.volunteer@mealrescue.org',
      password: 'MealRescue@2026',
    });

    const putRes = await volAgent.put('/api/v1/users/volunteer-profile').set(CSRF).send({
      vehicleType: 'CAR',
      maxCapacityKg: 45,
      isAvailable: true,
      currentLat: 23.233,
      currentLng: 77.43,
    });
    expect(putRes.status).toBe(200);
    expect(putRes.body.data.profile.vehicleType).toBe('CAR');

    const ngoAgent = request.agent(app);
    await ngoAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'coordinator@annadaanbhopal.org',
      password: 'MealRescue@2026',
    });
    const listRes = await ngoAgent.get('/api/v1/users/volunteers/available');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.volunteers.length).toBeGreaterThanOrEqual(1);
  });

  it('resolves geocode query using test geocoder adapter', async () => {
    const donorAgent = request.agent(app);
    await donorAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'canteen@manit.ac.in',
      password: 'MealRescue@2026',
    });
    const geoRes = await donorAgent.get('/api/v1/organizations/geocode?q=MP+Nagar+Bhopal');
    expect(geoRes.status).toBe(200);
    expect(geoRes.body.data.location.latitude).toBeTypeOf('number');
    expect(geoRes.body.data.location.longitude).toBeTypeOf('number');
  });
});
