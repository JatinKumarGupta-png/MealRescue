# MealRescue

**Save Food. Serve People. Reduce Waste.**

MealRescue is a full-stack smart food rescue and distribution platform connecting surplus edible food providers (**College Canteens, Restaurants, Hostels**) with **Verified NGOs** and **Volunteers**, supervised by **Platform Administrators**.

---

## Key Features
- **Four Role-Based Workspaces:** `DONOR`, `NGO`, `VOLUNTEER`, and `ADMIN` (strict RBAC + `OrganizationMember` backend ownership checks; `ADMIN` self-registration forbidden).
- **Food Safety Transparency:** Mandatory preparation time, storage instructions, allergen info, pickup deadline, donor safety confirmation checkbox, lazy + `node-cron` auto-expiration, and `FoodSafetyReport` workflow.
- **Deterministic Smart Matching (0–100):** Ranks verified, available NGOs by Haversine distance, meal capacity vs. estimated meals, and pickup deadline feasibility with transparent `reasons[]`.
- **Atomic Double-Claim Prevention:** Request acceptance runs inside `prisma.$transaction()` using conditional `updateMany` (`status = 'AVAILABLE' AND pickupDeadline > now`), returning `409 Conflict` on race conditions and auto-rejecting competing requests.
- **Interactive Leaflet Maps:** OpenStreetMap discovery pins, pickup-to-drop-off map markers, and click-to-drop pin coordinate picker.
- **Real-Data Impact Analytics:** Every impact metric is computed dynamically from completed `DELIVERED` records.
- **Security Controls:** `bcryptjs` (12 rounds), JWT access + refresh tokens in HTTP-only `SameSite=Lax` cookies, Vite same-origin proxy, `X-Requested-With: MealRescue` + `Origin` CSRF validation, `helmet`, strict CORS, `express-rate-limit`, Zod env & request validation, upload MIME/size validation, and persistent `AuditLog`.

---

## Tech Stack
- **Frontend:** React 18, Vite 6, Tailwind CSS 3, React Router 7, Axios, Leaflet (`react-leaflet`)
- **Backend:** Node.js (ESM), Express.js, Zod, Multer, `node-cron`, `bcryptjs`, `jsonwebtoken`
- **Database:** PostgreSQL 16 + Prisma ORM
- **Testing & CI:** Vitest, Supertest, React Testing Library, Playwright E2E, ESLint, Prettier, GitHub Actions

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js LTS (v20+)
- Docker Desktop running

### 2. Install & Configure
```bash
npm install
docker compose up -d
```
Copy `.env.example` templates if `.env` files are not already present (refer to [docs/environment-setup.md](docs/environment-setup.md)).

### 3. Migrate & Seed Database
```bash
cd apps/backend
npx prisma generate
npx prisma migrate deploy
node prisma/seed.js
```

### 4. Start Development Servers
From the repository root:
```bash
npm run dev
```
- Frontend: `http://localhost:5173` (proxies `/api` and `/uploads` to `:5000`)
- Backend API: `http://localhost:5000/api/v1/health`

---

## Verification Scripts
- `npm test` — Run backend (Vitest + Supertest against `mealrescue_test`) & frontend (Vitest + RTL) tests
- `npm run test:e2e` — Run Playwright end-to-end browser suite
- `npm run lint` — Run ESLint across all workspaces
- `npm run build` — Verify production frontend & backend builds

---

## Documentation
- [Product Requirements Document](docs/PRD.md)
- [System Architecture](docs/architecture.md)
- [Database Schema & ER Diagram](docs/database-schema.md)
- [API Documentation & OpenAPI 3.0 Spec](docs/api-documentation.md)
- [Environment Setup Guide](docs/environment-setup.md)
- [Testing Strategy](docs/testing-strategy.md)
- [Deployment Guide](docs/deployment.md)
- [Hackathon 3-Minute Demo Script](docs/DEMO_SCRIPT.md)
- [Bug Tracker](docs/BUGS.md)
