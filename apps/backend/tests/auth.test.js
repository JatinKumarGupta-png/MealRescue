import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/shared/prisma.js';
import { seedDatabase } from '../prisma/seed.js';

const CSRF = { 'X-Requested-With': 'MealRescue' };

describe('Phase 5 Auth, Cookies, RBAC & User Profile API', () => {
  const testEmail = `auth-donor-${Date.now()}@mealrescue.test`;

  beforeAll(async () => {
    await seedDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
  });

  it('forbids self-registration as ADMIN (403)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .set(CSRF)
      .send({
        email: 'wannabe-admin@mealrescue.test',
        password: 'Password@123',
        name: 'Fake Admin',
        role: 'ADMIN',
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Admin self-registration/i);
  });

  it('registers a DONOR, sets HTTP-only cookies, accesses /me, refreshes, and logs out', async () => {
    const agent = request.agent(app);

    const regRes = await agent
      .post('/api/v1/auth/register')
      .set(CSRF)
      .send({
        email: testEmail,
        password: 'Password@123',
        name: 'Test Canteen User',
        phone: '+91-9999999999',
        role: 'DONOR',
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.email).toBe(testEmail);
    expect(regRes.body.data.user.passwordHash).toBeUndefined();

    const setCookies = regRes.headers['set-cookie'];
    expect(setCookies).toBeDefined();
    expect(setCookies.some((c) => c.includes('mealrescue_access_token') && c.includes('HttpOnly'))).toBe(true);
    expect(setCookies.some((c) => c.includes('mealrescue_refresh_token') && c.includes('HttpOnly'))).toBe(true);

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(testEmail);

    const refreshRes = await agent.post('/api/v1/auth/refresh').set(CSRF);
    expect(refreshRes.status).toBe(200);

    const logoutRes = await agent.post('/api/v1/auth/logout').set(CSRF);
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get('/api/v1/auth/me');
    expect(afterLogout.status).toBe(401);
  });

  it('enforces RBAC: DONOR cannot access VOLUNTEER profile endpoint (403)', async () => {
    const agent = request.agent(app);
    const loginRes = await agent
      .post('/api/v1/auth/login')
      .set(CSRF)
      .send({
        email: 'canteen@manit.ac.in',
        password: 'MealRescue@2026',
      });

    expect(loginRes.status).toBe(200);

    const volRes = await agent.get('/api/v1/users/volunteer-profile');
    expect(volRes.status).toBe(403);
  });
});
