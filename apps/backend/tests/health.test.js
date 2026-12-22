import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/shared/prisma.js';

describe('Phase 4 Foundation: Health, CSRF & Error Handling', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('GET /api/v1/health returns 200 with database connected status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('connected');
  });

  it('blocks state-changing request without X-Requested-With: MealRescue header (403)', async () => {
    const res = await request(app).post('/api/v1/nonexistent').send({});
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/CSRF/i);
  });

  it('blocks state-changing request from disallowed Origin (403)', async () => {
    const res = await request(app)
      .post('/api/v1/nonexistent')
      .set('X-Requested-With', 'MealRescue')
      .set('Origin', 'https://evil-site.example.com')
      .send({});
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('returns standardized 404 for unknown API route', async () => {
    const res = await request(app).get('/api/v1/unknown-route');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Route not found/i);
  });
});
