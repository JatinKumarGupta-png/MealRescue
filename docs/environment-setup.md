# MealRescue — Environment & External Services Setup Guide

## 1. Environment Files Overview

Never commit real `.env`, `.env.local`, or `.env.test` files to Git. Only commit `.env.example` and `.env.test.example`.

| File | Purpose | Public vs Private |
| :--- | :--- | :--- |
| `MealRescue/.env` | Docker Compose PostgreSQL credentials (`POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`) | Private |
| `apps/backend/.env` | Backend development runtime config (`DATABASE_URL`, JWT secrets, `STORAGE_PROVIDER`, `CLIENT_URL`) | Private |
| `apps/backend/.env.test` | Isolated test database (`mealrescue_test`) & test JWT secrets used by Vitest/Supertest | Private |
| `apps/frontend/.env.local` | Frontend Vite config (`VITE_API_BASE_URL=/api/v1`) — NEVER place secrets in `VITE_*` variables | Public (bundled into client) |

---

## 2. Host (`localhost`) vs. Docker Container (`db`) Hostnames
- **Running Backend on your Host Machine (`npm run dev`):** Use `localhost` in `DATABASE_URL` (`postgresql://<user>:<pass>@localhost:5432/mealrescue`), because Docker maps container port `5432` to `localhost:5432`.
- **Running Backend Inside Docker Compose:** Use the service name `db` in `DATABASE_URL` (`postgresql://<user>:<pass>@db:5432/mealrescue`).

---

## 3. PostgreSQL (Local Docker)
1. Ensure Docker Desktop is running.
2. Start PostgreSQL from the project root:
   ```bash
   docker compose up -d
   ```
3. `docker/init-test-db.sql` runs automatically on first volume initialization to create the isolated `mealrescue_test` database alongside `mealrescue`.
4. Verify health:
   ```bash
   docker compose ps
   ```

---

## 4. JWT Access & Refresh Secrets
- Used to sign short-lived Access Tokens and HTTP-only Refresh Tokens.
- Generate strong 64-character hex secrets locally:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- Backend validates presence and minimum length on startup using Zod. Missing variables fail fast with a clear variable name hint without ever printing secret values.

---

## 5. File & Image Storage (`storage.service.js`)
### Local Mode (Default — Zero Blockers)
- `STORAGE_PROVIDER=local`
- Saves uploaded food images and NGO verification documents into `apps/backend/uploads/` and serves them at `/uploads/...` (proxied by Vite during local development).

### Upgrading to Supabase Storage (Optional / Production)
1. Create a free Supabase project at https://supabase.com.
2. Create storage buckets (e.g. `food-images` as public or signed, and `verification-docs` as private).
3. Copy **Project URL** (`SUPABASE_URL`) and **Service Role Key** (`SUPABASE_SERVICE_ROLE_KEY`) from Project Settings -> API.
4. Set in `apps/backend/.env`:
   ```env
   STORAGE_PROVIDER=supabase
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   SUPABASE_BUCKET=food-images
   ```
5. Verify upload by creating a listing with an image and confirming the returned URL resolves cleanly.

---

## 6. Maps & Geocoding (Leaflet + OpenStreetMap + Nominatim)
- Frontend uses `leaflet` + `react-leaflet` with OpenStreetMap tile URLs (no API key required).
- Backend geocoding adapter uses Nominatim (`https://nominatim.openstreetmap.org/search`) with a mandatory custom `User-Agent` header (`NOMINATIM_USER_AGENT`) and rate-limit protection (1 req/sec throttle + graceful fallback).
- If Nominatim is unreachable or rate-limited, users can drop a pin directly on the interactive Leaflet map to set `latitude` and `longitude`.
- Automated tests mock Nominatim responses to stay fast and deterministic.

---

## 7. Troubleshooting
- **Port `5432` already in use:** Stop any local PostgreSQL Windows service (`Stop-Service postgresql*`) or change `POSTGRES_PORT` in root `.env` and update `DATABASE_URL` accordingly.
- **`mealrescue_test` database missing:** If Docker volume already existed before `init-test-db.sql`, create it manually:
  ```bash
  docker exec -it mealrescue-postgres psql -U mealrescue -d mealrescue -c "CREATE DATABASE mealrescue_test;"
  ```
- **Cookies not sent in local browser:** Ensure frontend runs via Vite (`http://localhost:5173`) calling `/api/v1/...` (proxied to `http://localhost:5000`), not calling `http://localhost:5000` directly across ports.
