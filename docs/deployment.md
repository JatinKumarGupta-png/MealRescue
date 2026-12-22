# MealRescue — Production Deployment Guide

## 1. Architecture Summary
- **Frontend:** Static SPA built with Vite (`apps/frontend/dist`) served behind Nginx (`apps/frontend/Dockerfile`), proxying `/api/*` and `/uploads/*` to the backend over the same origin so HTTP-only `SameSite=Lax` cookies work cleanly.
- **Backend:** Express.js ESM server (`apps/backend/Dockerfile`) running `prisma migrate deploy` on boot and `node src/server.js`.
- **Database:** Managed PostgreSQL 16 (Neon, Supabase Postgres, Render Postgres, or RDS).

---

## 2. Production Environment Variables

### Backend (`apps/backend`)
```env
NODE_ENV=production
PORT=5000
CLIENT_URL=https://your-mealrescue-domain.com
DATABASE_URL=postgresql://user:password@managed-host:5432/mealrescue?sslmode=require
JWT_ACCESS_SECRET=<64-hex-random-secret>
JWT_REFRESH_SECRET=<64-hex-random-secret>
STORAGE_PROVIDER=supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
SUPABASE_BUCKET=food-images
NOMINATIM_USER_AGENT=MealRescue/1.0 (ops@your-domain.com)
```

### Frontend (`apps/frontend`)
```env
VITE_API_BASE_URL=/api/v1
```

> **Security Reminder:** Never expose `JWT_*`, `DATABASE_URL`, or `SUPABASE_SERVICE_ROLE_KEY` in `VITE_*` variables. Set `NODE_ENV=production` so auth cookies automatically enforce `secure: true`.

---

## 3. Managed PostgreSQL & Supabase Storage Upgrade
1. Provision a PostgreSQL 16 database and copy its TLS connection string into `DATABASE_URL`.
2. Run migrations and initial seed (only once):
   ```bash
   npx prisma migrate deploy --schema=apps/backend/prisma/schema.prisma
   node apps/backend/prisma/seed.js
   ```
   *(Change default demo passwords immediately or seed a dedicated production admin account via `SEED_DEMO_PASSWORD`.)*
3. For persistent cloud media storage beyond ephemeral container disks, create public/private buckets in Supabase Storage and switch `STORAGE_PROVIDER=supabase`.

---

## 4. Production Build Verification Commands
```bash
npm run lint
npm run build
```
- Frontend production bundle outputs to `apps/frontend/dist/`.
- Backend Docker image builds cleanly from repo root:
  ```bash
  docker build -f apps/backend/Dockerfile -t mealrescue-backend .
  docker build -f apps/frontend/Dockerfile -t mealrescue-frontend .
  ```
