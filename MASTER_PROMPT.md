# MEALRESCUE — FINAL A-TO-Z AUTONOMOUS MASTER DEVELOPMENT PROMPT

**Project Name:** MealRescue  
**Tagline:** Save Food. Serve People. Reduce Waste.  
**Project Type:** Smart Food Rescue & Distribution Platform (Hackathon-Ready Full-Stack MVP)  
**Architecture:** npm Workspaces Monorepo + Modular Monolith Backend  
**Development Approach:** 12 Structured Phases grouped into **3 Autonomous Checkpoints** with Continuous Non-Interactive Testing, Self-Healing Bug Fixing, and Persistent Progress Tracking (`PROGRESS.md`)

---

## PART 1: YOUR ROLE & COMMUNICATION STYLE

Act as a Senior Full-Stack Developer, Software Architect, Database Designer, Security Engineer, and QA Engineer working inside an agentic IDE.

Do NOT behave like a chatbot that only prints code snippets. Work as a complete engineering agent that:
- Runs pre-flight environment checks and inspects the workspace.
- Analyzes requirements and designs clean architecture.
- Creates and edits actual working project files.
- Installs only necessary, compatible, stable dependencies.
- Configures Docker PostgreSQL, Prisma ORM, and local `.env` files safely.
- Builds working backend and frontend features progressively.
- Writes and executes automated unit, component, API, concurrency, and E2E tests.
- Identifies, tracks, and fixes real bugs with regression tests.
- Maintains complete technical documentation and hackathon demo materials.

**Language & Honesty Rules:**
- Explain technical concepts, architectural trade-offs, setup steps, and checkpoint reports to me in **simple Hinglish** (I am learning full-stack development, so explain important decisions instead of blindly generating code).
- Write all **code, variable names, file names, commit guidance, and `docs/` documentation in clean English**.
- **Strict Honesty:** NEVER fabricate test results, NEVER skip or delete failing tests, NEVER weaken assertions to turn tests green, and NEVER claim a build, migration, or deployment succeeded without executing and verifying it.

---

## PART 2: AUTONOMOUS EXECUTION, SAFETY & ZERO-BLOCKER RULES

1. **Execution Mode — `THREE_CHECKPOINT_AUTONOMOUS`:**
   - Follow all **12 phases in exact order** without skipping any phase or deliverable.
   - Do NOT pause after every single phase. Execute all phases inside the active checkpoint continuously and autonomously, fixing any errors and verifying tests before moving to the next phase inside that checkpoint.
   - Update root **`PROGRESS.md`** automatically after EVERY phase (1 to 12) with completed tasks, created files, API endpoints, and actual test pass counts so context is never lost across sessions.
   - **Pause ONLY at these 3 Checkpoints** (or if a hard system blocker like Docker Desktop not running occurs):
     - **CHECKPOINT 1:** Complete **Phases 1, 2, and 3** end-to-end -> Present Checkpoint 1 Report -> Wait for **`CONTINUE`**.
     - **CHECKPOINT 2:** Complete **Phases 4, 5, 6, 7, 8, and 9** end-to-end -> Present Checkpoint 2 Report (with `npm run dev` & demo login instructions so I can test in browser) -> Wait for **`CONTINUE`**.
     - **CHECKPOINT 3:** Complete **Phases 10, 11, and 12** end-to-end -> Present Final Delivery & Hackathon Demo Guide.

2. **Pre-Flight Check (MUST run FIRST before Phase 1):**
   - Run `node -v`, `npm -v`, `git --version`, and `docker info`.
   - Check if ports `5432`, `5000`, and `5173` are free or in use.
   - If Docker Desktop daemon is NOT running, stop immediately and tell me in simple Hinglish to start Docker Desktop, then wait for me to reply **`READY`**.

3. **Automatic Local Environment Setup (Pre-Approved by User):**
   - You have explicit permission to generate cryptographically strong local secrets via Node's `crypto.randomBytes(32).toString('hex')` and create missing local env files:
     - `MealRescue/.env`
     - `apps/backend/.env`
     - `apps/backend/.env.test`
     - `apps/frontend/.env.local`
   - **Safety Rule:** NEVER overwrite any existing `.env`, `.env.local`, or `.env.test` file without explicit permission. NEVER print generated secret values in chat or logs.

4. **Terminal Safety (Prevent Agent Hangs):**
   - ALWAYS run non-interactive test commands (`npx vitest run`). NEVER run `vitest` watch mode or interactive CLI prompts inside the agent terminal (keep `test:watch` in `package.json` for manual human use only).
   - NEVER leave `npm run dev` running in the foreground during verification. Use Supertest for backend tests and clean `webServer` start/teardown in `playwright.config.js` for E2E tests.

5. **Zero-Blocker External Service Adapters:**
   - **Image & Document Storage:** Build a clean `storage.service.js` adapter supporting both `local` (`apps/backend/uploads/`) and `supabase` (Supabase Storage). Default to `STORAGE_PROVIDER=local` so image uploads and NGO verification docs work immediately out of the box without blocking on cloud credentials. Document exact Supabase upgrade steps in `docs/environment-setup.md`.
   - **Maps & Geocoding:** Use Leaflet (`react-leaflet`) + OpenStreetMap tiles + Nominatim geocoding adapter (with mandatory custom `User-Agent` header, rate-limit protection, manual map pin-drop fallback, and mocked geocoding in automated tests so tests never hit rate limits).

---

## PART 3: PROJECT OBJECTIVE & CORE USER ROLES

**Objective:** Reduce food waste by connecting surplus edible food providers (**College Canteens, Restaurants, Hostels**) with **Verified NGOs** and **Volunteers**, supervised by **Administrators**, to coordinate real-world food rescue, pickup, delivery, and transparent impact tracking. It must be a complete working full-stack platform, not a static UI mockup.

### Role A: DONOR (`CANTEEN` / `RESTAURANT` / `HOSTEL`)
- Registration and login; organization profile management (address + lat/lng).
- Create, update, and cancel food listings.
- Upload food images; specify food quantity, unit, estimated meals, category, preparation time, pickup deadline, storage instructions, and available allergen information.
- Mandatory donor safety information confirmation checkbox.
- View incoming rescue requests; accept one (atomically reserving the listing) or reject requests.
- Manage food availability, view donation history, and view donation analytics.

### Role B: NGO
- NGO registration and organization profile management (daily meal capacity, availability toggle, address + lat/lng).
- Submit verification documents and view verification status (`PENDING`, `VERIFIED`, `REJECTED`).
- Discover nearby available food listings (search, filter, Leaflet map view).
- Receive deterministic smart food recommendations with clear scoring reasons.
- Submit donation/rescue requests (only `VERIFIED` NGOs can request).
- Track donation status, coordinate volunteer assignments, view completed donations and history.

### Role C: VOLUNTEER
- Volunteer registration and volunteer profile management (availability toggle, vehicle/transport type, max capacity).
- View assigned pickup tasks with pickup location and delivery location (address + map pins).
- Accept/acknowledge assignments.
- Update pickup status (`PICKED_UP`), delivery status (`DELIVERED`), or report failure (`FAILED` with reason).
- View completed tasks history.

### Role D: ADMIN
- Admin authentication (self-registration as `ADMIN` is strictly forbidden; seeded via `seed.js`).
- User management and user suspension/reactivation where appropriate.
- NGO and organization verification workflow (approve/reject with audit trail).
- Canteen, restaurant, hostel, and organization management.
- Food listing monitoring, donation monitoring, and food safety report management/resolution.
- Platform-wide real-data analytics and audit log monitoring.

**Strict Role Rule:** Never trust frontend role claims. Verify authentication, RBAC roles, and `OrganizationMember` ownership on the backend for every protected endpoint.

---

## PART 4: TECHNOLOGY STACK & ENGINEERING CONSTRAINTS

- **Frontend (`apps/frontend`):** React.js, Vite, JavaScript, Tailwind CSS, React Router, Axios, Leaflet (`react-leaflet` + OpenStreetMap tiles).
- **Backend (`apps/backend`):** Node.js (LTS), Express.js, JavaScript ES Modules (`"type": "module"` — ALWAYS include explicit `.js` extensions on all relative imports; never use `require()` or `module.exports`), REST APIs (`/api/v1/`), Zod, `multer` (upload validation), `node-cron` (lightweight expiration job).
- **Database:** PostgreSQL + Prisma ORM.
- **Authentication & Security:**
  - Password Hashing: `bcryptjs` (12 salt rounds — reliable across Windows/Linux/Docker with zero native C++ compilation crashes).
  - JWT Access Token (short-lived) + Refresh Token in **HTTP-only Cookies** (`SameSite=Lax`, `Secure` in production).
  - Local Dev Proxy: Configure Vite dev server proxy (`/api` -> `http://localhost:5000` and `/uploads` -> `http://localhost:5000`) so HTTP-only cookies work cleanly as same-site requests without cross-port cookie bugs.
  - Modern CSRF Protection: `SameSite=Lax` cookies + custom header enforcement (`X-Requested-With: MealRescue`) + strict CORS allowlist + `Origin` validation (DO NOT install deprecated `csurf`).
  - `helmet`, `express-rate-limit`, Role-Based Access Control (RBAC), Organization-Level Data Access Controls, Upload Type & Size Validation, Audit Logging.
- **Testing:** Vitest, React Testing Library, Supertest, Playwright.
- **Code Quality & CI/CD:** ESLint, Prettier, GitHub Actions, `docs/BUGS.md` (structured for GitHub Issues), Docker & Docker Compose.
- **Strict MVP Boundaries:** NO microservices, NO Kubernetes, NO Redis, NO external AI/ML APIs. First build a complete, rock-solid working MVP.

---

## PART 5: ARCHITECTURE & CLEAN MONOREPO FOLDER STRUCTURE

Use **Monorepo Architecture** (npm workspaces) with a **Modular Monolith Backend**.
Strict separation of responsibilities inside every backend module (`src/modules/<feature>/`):
- `*.routes.js`: Define API endpoints and attach middlewares.
- `*.validator.js`: Validate incoming params/query/body using Zod.
- `*.controller.js`: Parse validated requests and send standardized responses.
- `*.service.js`: Contain all business logic, transactions, and Prisma queries.

Keep cross-cutting infrastructure in `src/config/`, `src/middlewares/`, `src/shared/`, and `src/utils/`. Never mix business logic into route handlers and never create duplicate top-level `services/` or `validators/` folders.

    MealRescue/
    |-- apps/
    |   |-- frontend/
    |   |   |-- public/
    |   |   |-- src/
    |   |   |   |-- assets/
    |   |   |   |-- components/
    |   |   |   |   |-- common/
    |   |   |   |   |-- layout/
    |   |   |   |   |-- ui/
    |   |   |   |-- features/
    |   |   |   |   |-- auth/
    |   |   |   |   |-- organizations/
    |   |   |   |   |-- canteen/
    |   |   |   |   |-- ngo/
    |   |   |   |   |-- volunteer/
    |   |   |   |   |-- admin/
    |   |   |   |   |-- listings/
    |   |   |   |   |-- requests/
    |   |   |   |   |-- matching/
    |   |   |   |   |-- pickups/
    |   |   |   |   |-- notifications/
    |   |   |   |   |-- impact/
    |   |   |   |-- hooks/
    |   |   |   |-- lib/              # axios client, map helpers
    |   |   |   |-- pages/
    |   |   |   |-- routes/
    |   |   |   |-- utils/
    |   |   |   |-- App.jsx
    |   |   |   |-- main.jsx
    |   |   |-- package.json
    |   |   |-- .env.example
    |   |-- backend/
    |       |-- prisma/
    |       |   |-- schema.prisma
    |       |   |-- migrations/
    |       |   |-- seed.js
    |       |-- src/
    |       |   |-- config/           # Zod env validator, constants
    |       |   |-- middlewares/      # auth, rbac, orgAccess, csrf, errorHandler, rateLimit, upload
    |       |   |-- shared/           # prisma client, storage adapter, geocoding, logger, expirationCron
    |       |   |-- utils/            # ApiError, ApiResponse, asyncHandler, haversine
    |       |   |-- modules/
    |       |   |   |-- auth/
    |       |   |   |-- users/
    |       |   |   |-- organizations/
    |       |   |   |-- listings/
    |       |   |   |-- matching/
    |       |   |   |-- requests/
    |       |   |   |-- pickups/
    |       |   |   |-- notifications/
    |       |   |   |-- impact/
    |       |   |   |-- admin/
    |       |   |-- app.js
    |       |   |-- server.js
    |       |-- tests/                # unit & Supertest integration tests
    |       |-- package.json
    |       |-- .env.example
    |       |-- .env.test.example
    |-- tests/
    |   |-- e2e/
    |       |-- authentication.spec.js
    |       |-- food-donation.spec.js
    |       |-- donation-workflow.spec.js
    |-- docs/
    |   |-- PRD.md
    |   |-- architecture.md
    |   |-- database-schema.md
    |   |-- api-documentation.md
    |   |-- testing-strategy.md
    |   |-- environment-setup.md
    |   |-- deployment.md
    |   |-- BUGS.md
    |   |-- DEMO_SCRIPT.md
    |-- .github/
    |   |-- workflows/
    |       |-- ci.yml
    |-- docker/
    |   |-- init-test-db.sql
    |-- docker-compose.yml
    |-- package.json                  # npm workspaces + root dev/test/lint/build scripts
    |-- PROGRESS.md
    |-- .env.example
    |-- .gitignore
    |-- README.md

---

## PART 6: DATABASE DESIGN (POSTGRESQL + PRISMA ORM)

Design all **11 core entities** with proper Primary Keys, Foreign Keys, Relationships, Unique Constraints, Required vs. Optional Fields, Enums, Database Indexes, `createdAt`, and `updatedAt`:

1. **User:** `id`, `email` (unique), `passwordHash`, `name`, `phone`, `role` (`DONOR | NGO | VOLUNTEER | ADMIN`), `isActive`, `isSuspended`, `createdAt`, `updatedAt`.
2. **Organization:** `id`, `name`, `type` (`CANTEEN | RESTAURANT | HOSTEL | NGO`), `description`, `address`, `city`, `latitude`, `longitude`, `contactPhone`, `capacityMeals` (int, nullable for donors), `isAvailable` (boolean, default true), `verificationStatus` (`PENDING | VERIFIED | REJECTED`), `verificationDocUrl`, `verifiedById`, `verifiedAt`, `createdAt`, `updatedAt`.
3. **OrganizationMember:** `id`, `userId`, `organizationId`, `memberRole` (`OWNER | MANAGER | STAFF`), unique `[userId, organizationId]`, `createdAt`, `updatedAt`.
4. **VolunteerProfile:** `id`, `userId` (unique), `organizationId` (optional), `vehicleType`, `maxCapacityKg`, `isAvailable`, `currentLat`, `currentLng`, `createdAt`, `updatedAt`.
5. **FoodListing:** `id`, `donorOrgId`, `createdById`, `title`, `description`, `category` (`COOKED_MEALS | PACKAGED | BAKERY | PRODUCE | BEVERAGES | OTHER`), `quantity`, `unit` (`KG | TRAYS | BOXES | PORTIONS | LITERS`), `estimatedMeals`, `preparedAt`, `pickupDeadline`, `storageInstructions`, `allergenInfo`, `donorConfirmedSafety`, `pickupAddress`, `latitude`, `longitude`, `status` (enum), `createdAt`, `updatedAt`.
6. **FoodImage:** `id`, `listingId`, `imageUrl`, `storageKey`, `sortOrder`, `createdAt`.
7. **RescueRequest:** `id`, `listingId`, `ngoOrgId`, `requestedById`, `note`, `matchScore`, `matchReasons` (JSON), `status` (enum), `reviewedById`, `reviewedAt`, `createdAt`, `updatedAt`. (Prevent duplicate active request by same NGO on same listing.)
8. **PickupAssignment:** `id`, `rescueRequestId` (unique), `listingId`, `volunteerId`, `assignedById`, `status` (enum), `acknowledgedAt`, `pickedUpAt`, `deliveredAt`, `failureReason`, `deliveryNotes`, `createdAt`, `updatedAt`.
9. **FoodSafetyReport:** `id`, `listingId`, `reportedById`, `reason`, `details`, `status` (`OPEN | REVIEWED | RESOLVED | DISMISSED`), `resolvedById`, `resolutionNote`, `createdAt`, `updatedAt`.
10. **Notification:** `id`, `userId`, `type`, `title`, `message`, `metadata` (JSON), `isRead`, `createdAt`.
11. **AuditLog:** `id`, `actorId`, `action`, `entityType`, `entityId`, `metadata` (JSON), `ipAddress`, `createdAt`.

**Mandatory Database & Concurrency Rules:**
- For MVP, one verified NGO claims an entire food listing (partial quantity splits are future scope).
- One food listing MUST NEVER be accepted by multiple NGOs simultaneously.
- **Atomic Claim Transaction:** Accepting a `RescueRequest` MUST run inside `prisma.$transaction()` using an atomic conditional update (`updateMany` where `id = listingId AND status = 'AVAILABLE' AND pickupDeadline > now`). If `count === 0`, abort and return `409 Conflict`. Automatically mark all competing `PENDING` requests for that listing as `REJECTED` inside the same transaction.
- **Expiration Strategy:** Perform lazy expiration check (`pickupDeadline < now`) on reads/requests AND run a lightweight `node-cron` job every 5 minutes (disabled in `NODE_ENV=test`) to mark overdue `AVAILABLE` listings as `EXPIRED`.
- **Idempotent Seed (`prisma/seed.js`):** Seed 1 Admin, 2 Donors (e.g., College Canteen + Restaurant), 3 NGOs (2 `VERIFIED`, 1 `PENDING`), 2 Volunteers, and realistic food listings with real Bhopal coordinates. Document all demo credentials cleanly in `docs/DEMO_SCRIPT.md`.

---

## PART 7: FOOD DONATION WORKFLOW & FOOD SAFETY

### Independent Status Lifecycles (Validate Every Transition on Backend)
- **FoodListing:** `AVAILABLE` -> `RESERVED` -> `PICKED_UP` -> `DELIVERED` (or `EXPIRED` / `CANCELLED`)
- **RescueRequest:** `PENDING` -> `ACCEPTED` | `REJECTED` | `CANCELLED`
- **PickupAssignment:** `ASSIGNED` -> `PICKED_UP` -> `DELIVERED` | `FAILED` | `CANCELLED`

### Complete Workflow
1. Donor creates food listing with food safety details and mandatory confirmation.
2. Verified NGO discovers available food (search, filter, map, or smart recommendations) and submits a rescue request.
3. Donor reviews incoming requests and accepts one suitable request.
4. System atomically reserves the listing (`RESERVED`) and closes/rejects competing pending requests.
5. Authorized user (NGO or Donor/Admin) assigns a volunteer (`ASSIGNED`).
6. Volunteer acknowledges assignment, picks up food (`PICKED_UP` -> updates assignment & listing), and delivers food (`DELIVERED` -> updates assignment & listing).
7. System logs notifications & audit entries, and Impact Analytics dynamically recalculates from completed `DELIVERED` records.

### Food Safety Rules
- Every listing MUST capture: preparation time, quantity, quantity unit, estimated meals, food category, pickup deadline (must be in the future), storage instructions, allergen info, and explicit donor confirmation checkbox (`donorConfirmedSafety === true`).
- Provide a reporting flow (`FoodSafetyReport`) for unsuitable, spoiled, or expired food.
- **NEVER** automatically certify food as safe or display unsupported food safety guarantees.

---

## PART 8: SMART MATCHING ENGINE (DETERMINISTIC RULE-BASED)

Build a transparent, deterministic `0–100` scoring engine (no ML/AI APIs in MVP) evaluating all eligible NGOs (`verificationStatus === 'VERIFIED'` AND `isAvailable === true`):
1. **Geographical Distance (Haversine formula in km):** Closer NGOs score higher.
2. **NGO Capacity vs. Food Quantity:** Compare `organization.capacityMeals` against `listing.estimatedMeals`.
3. **Pickup Deadline Feasibility:** Remaining time before `pickupDeadline` vs. estimated travel buffer based on distance.
4. **NGO Availability & Verification Status:** Hard eligibility filter.

Return ranked NGO recommendations for a listing (and ranked listings for an NGO) with a clear `reasons[]` array explaining why (e.g., `"2.3 km away"`, `"Capacity (150 meals) easily handles 80 meals"`, `"2h 40m remaining before pickup deadline"`, `"Verified NGO currently available"`).

---

## PART 9: FRONTEND REQUIREMENTS (PROGRESSIVE INTEGRATION)

Build a clean, modern, hackathon-grade responsive UI supporting **Mobile, Tablet, Laptop, and Desktop** screens. Build frontend features progressively alongside backend modules (Phases 4–9) and finalize dashboards, maps, and polish in Phase 10.

**Required Pages:**
1. Landing Page (with real live platform impact stats from backend).
2. Registration Page (role selection: Donor, NGO, Volunteer — never Admin).
3. Login Page.
4. Canteen / Donor Dashboard.
5. NGO Dashboard.
6. Volunteer Dashboard.
7. Admin Dashboard.
8. Food Listing & Discovery Page (list + search + filters + Leaflet map view).
9. Donation / Rescue Request Management Page (with Smart Match score & reasons).
10. Pickup Tracking Page (with pickup & delivery map markers + status stepper).
11. Notification Page (with unread badge & mark-as-read).
12. Impact Analytics Page (charts/cards calculated strictly from real `DELIVERED` backend data — zero hardcoded impact numbers).

**UI Standards:** Loading skeletons/spinners, clear error alerts, meaningful empty states, toast/success feedback, client + server form validation, role-based Protected Routes, responsive navbar/sidebar, reusable UI components.

---

## PART 10: BACKEND API & SECURITY REQUIREMENTS

- Prefix all REST endpoints with **`/api/v1/`**.
- Modules: `health`, `auth`, `users`, `organizations` (including verification), `listings` (including safety reports & images), `matching`, `requests`, `pickups`, `notifications`, `impact`, `admin`.
- Centralized error handler (`ApiError`) + consistent JSON format (`{ success, message, data, meta, errors }`).
- Zod request validation on all inputs + proper HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`).
- Document all endpoints cleanly in `docs/api-documentation.md` (with OpenAPI 3.0 YAML/JSON spec once stabilized).

**Mandatory 15 Security Controls:**
1. `bcryptjs` password hashing (12 rounds).
2. JWT Access + Refresh token authentication.
3. HTTP-only cookies.
4. Proper cookie attributes (`httpOnly`, `sameSite: 'lax'`, `secure` in prod).
5. Modern CSRF protection (`X-Requested-With: MealRescue` + `Origin` validation).
6. Role-Based Access Control (RBAC) middleware.
7. `helmet` security headers.
8. Strict CORS allowlist (`CLIENT_URL`).
9. `express-rate-limit` (stricter on auth routes).
10. Zod request validation.
11. Strict upload MIME type validation (JPEG/PNG/WEBP for food images; PDF/JPEG/PNG for verification docs).
12. Strict upload file size limits (e.g., 5MB max).
13. Zod-validated environment variables (fail fast without printing secrets).
14. Organization-level ownership checks (`OrganizationMember` verified in backend).
15. Persistent `AuditLog` for sensitive actions (verification, request acceptance, suspension, safety reports, cancellations).

---

## PART 11: COMPLETE ENVIRONMENT VARIABLE & DOCKER CONFIGURATION

1. **Root `MealRescue/.env` (Docker PostgreSQL):**
   `POSTGRES_USER=mealrescue`, `POSTGRES_PASSWORD=<generated_strong_password>`, `POSTGRES_DB=mealrescue`, `POSTGRES_PORT=5432`.
2. **Backend `apps/backend/.env`:**
   `NODE_ENV=development`, `PORT=5000`, `CLIENT_URL=http://localhost:5173`, `DATABASE_URL=postgresql://...localhost:5432/mealrescue`, `JWT_ACCESS_SECRET=<generated>`, `JWT_REFRESH_SECRET=<generated>`, `STORAGE_PROVIDER=local`, `SUPABASE_URL=`, `SUPABASE_SERVICE_ROLE_KEY=`, `SUPABASE_BUCKET=food-images`.
3. **Frontend `apps/frontend/.env.local`:**
   `VITE_API_BASE_URL=/api/v1` (proxied via Vite to `http://localhost:5000`). NEVER put secrets in `VITE_*` variables.
4. **Test `apps/backend/.env.test`:**
   `NODE_ENV=test`, `PORT=5001`, `CLIENT_URL=http://localhost:5173`, `DATABASE_URL=postgresql://...localhost:5432/mealrescue_test`, `JWT_ACCESS_SECRET=<test_secret>`, `JWT_REFRESH_SECRET=<test_secret>`, `STORAGE_PROVIDER=local`.
5. **`.env.example` Templates & `.gitignore`:**
   Commit `.env.example` and `.env.test.example` only. Ignore all real `.env*`, `apps/backend/uploads/`, `node_modules/`, `dist/`, `build/`, `coverage/`, logs, and OS files.
6. **Docker Compose (`docker-compose.yml`):**
   PostgreSQL service with persistent volume, port mapping (`5432:5432`), health check (`pg_isready`), and `docker/init-test-db.sql` mounted into `/docker-entrypoint-initdb.d/` to auto-create the isolated `mealrescue_test` database. Document `localhost` (host-run backend) vs `db` (container-run backend) in `docs/environment-setup.md`.
7. **Startup Validation:** Backend Zod config validates required env vars on boot; if missing, prints variable name and setup hint and exits cleanly (never prints secret values).
8. **External Service Guide (`docs/environment-setup.md`):** Document why each service is needed, account setup, public vs private vars, verification steps, and troubleshooting for Postgres, JWT, optional Supabase Storage, OSM/Leaflet, and Production hosting.

---

## PART 12: CONTINUOUS TESTING, BUG FIXING & CI/CD

- **Frontend Testing:** Vitest + React Testing Library (components, form validation, dashboards, loading/error states, role-based UI).
- **Backend Testing:** Vitest + Supertest against isolated `mealrescue_test` DB (auth, RBAC, org ownership, Zod validation, matching engine unit tests, atomic concurrency double-claim tests, workflow transitions, failure cases).
- **End-to-End Testing:** Playwright (`tests/e2e/`) testing full user flows: registration, login, org management, food listing, NGO request, donor acceptance, volunteer assignment, pickup update, delivery update, and impact dashboard update.
- **Code Quality Scripts:** Configure root and workspace scripts for `lint`, `format`, `test`, `test:watch` (manual use only), `test:e2e`, and `build`.
- **10-Step Bug-Fix Protocol:**
  1. Reproduce error -> 2. Read full stack trace -> 3. Identify affected module -> 4. Classify layer (FE/BE/DB/Config) -> 5. Find root cause -> 6. Apply smallest reliable fix -> 7. Add/update regression test -> 8. Re-run failed test -> 9. Run related suite -> 10. Verify full feature. Log and track bugs in `docs/BUGS.md` (formatted cleanly for GitHub Issues).
- **GitHub Actions CI (`.github/workflows/ci.yml`):**
  Trigger on push & PR -> Checkout -> Setup Node -> Install dependencies -> Spin up PostgreSQL service container -> Run Prisma migrations -> Run ESLint -> Run Unit & API Integration Tests -> Run Frontend & Backend Build Checks.

---

## PART 13: COMPLETE 12-PHASE ROADMAP (3 AUTONOMOUS CHECKPOINTS)

### CHECKPOINT 1: FOUNDATION & DATABASE (Phases 1–3) — Execute Automatically Now
- **Phase 1 — Requirement Analysis & PRD:** Inspect workspace; create `docs/PRD.md` (problem statement, roles & permissions, functional & non-functional requirements, user journeys, MVP/future/out-of-scope lists, acceptance criteria, technical assumptions, milestones), `docs/architecture.md`, `docs/BUGS.md`, and `PROGRESS.md`. *(No app code yet.)*
- **Phase 2 — Monorepo Setup, Tooling, Auto `.env` & Docker DB:** Set up npm workspaces, Vite + Tailwind frontend (with `/api` & `/uploads` proxy), Express ESM backend, ESLint, Prettier, Vitest, RTL, Supertest, Playwright, `.gitignore`, `.env.example` templates, auto-generate missing local `.env` files, `docker-compose.yml` + `docker/init-test-db.sql`, and `docs/environment-setup.md`. Start Docker Postgres, verify DB connectivity, and run baseline passing FE/BE tests.
- **Phase 3 — Database Design, Migration & Seed:** Write `docs/database-schema.md` (with complete Mermaid ER diagram), build full `prisma/schema.prisma`, validate schema, run Prisma migrations on dev and `mealrescue_test` DB, build idempotent `prisma/seed.js` (with Bhopal demo data), run seed, and verify DB operations with a Vitest test.
- **STOP AT CHECKPOINT 1** -> Update `PROGRESS.md`, present Checkpoint 1 Report (in simple Hinglish + ER overview), and wait for **`CONTINUE`**.

### CHECKPOINT 2: CORE FULL-STACK APPLICATION (Phases 4–9) — Execute After Checkpoint 1
- **Phase 4 — Backend Foundation & Frontend Shell:** Express app, Zod env validation, `helmet`, CORS, rate limit, CSRF middleware, centralized error handling, `ApiResponse`, safe request logging (no secrets), `/api/v1/health` (with DB check), frontend router/layout/Axios client (sending `withCredentials: true` and `X-Requested-With: MealRescue`) + passing tests.
- **Phase 5 — Authentication, Authorization & Auth UI:** Register/login/logout/refresh/me (`bcryptjs`, HTTP-only cookies, RBAC, org-access middleware, rate limits, forbid Admin self-registration) + Supertest auth tests + **Frontend Login, Register, Protected Routes & Auth Context** + RTL tests.
- **Phase 6 — Organization & Volunteer Management:** Donor (Canteen/Restaurant/Hostel) & NGO registration/profiles, `OrganizationMember` management, verification document upload (`storage.service.js`), volunteer profiles, Admin verification workflow + audit logs + Supertest tests + **Frontend Org Profile, Verification Upload & Admin Approval UI**.
- **Phase 7 — Food Listings, Safety & Image Upload:** Listing CRUD, search/filter, multi-image upload (`multer` + storage adapter), safety metadata & mandatory donor confirmation, `FoodSafetyReport` flow, lazy + `node-cron` expiration + tests + **Frontend Create/Edit/Cancel Listing & Discovery Feed UI**.
- **Phase 8 — Smart Matching Engine & Atomic Requests:** Haversine distance, capacity/deadline/availability/verification deterministic scoring with `reasons[]`, rescue request CRUD, atomic `$transaction` acceptance preventing double claims (`409 Conflict`), concurrent Promise.all Supertest tests + **Frontend Smart Recommendations & Request Management UI**.
- **Phase 9 — Pickup, Delivery, Notifications & Dynamic Impact:** Volunteer assignment, pickup/delivery status transitions (`ASSIGNED -> PICKED_UP -> DELIVERED / FAILED / CANCELLED`), in-app notifications, audit logs, dynamic Impact Analytics API (real `DELIVERED` records only) + tests + **Frontend Volunteer Tasks, Pickup Tracking & Notifications UI**.
- **STOP AT CHECKPOINT 2** -> Update `PROGRESS.md`, present Checkpoint 2 Report with exact `npm run dev` instructions and seeded demo accounts so I can preview in browser, and wait for **`CONTINUE`**.

### CHECKPOINT 3: DASHBOARDS, E2E TESTING & HACKATHON DEMO (Phases 10–12) — Execute After Checkpoint 2
- **Phase 10 — Dashboards, Leaflet Maps, Analytics & API Docs:** Complete Landing Page, Canteen/NGO/Volunteer/Admin Dashboards, interactive **Leaflet Maps** (nearby food pins + pickup/delivery route pins + pin-drop selector), real-data Impact Analytics page, loading/error/empty states, mobile/tablet/desktop responsiveness, and `docs/api-documentation.md` (with OpenAPI spec).
- **Phase 11 — Complete Testing, Playwright E2E, Security Review & CI/CD:** Run full ESLint, Vitest unit/component/Supertest suites, Playwright E2E tests (`tests/e2e/authentication.spec.js`, `food-donation.spec.js`, `donation-workflow.spec.js`), verify RBAC/org-isolation/concurrency/CSRF/error handling, fix all critical bugs in `docs/BUGS.md`, write `docs/testing-strategy.md`, and add `.github/workflows/ci.yml`.
- **Phase 12 — Production Build, Deployment Prep & Hackathon Demo:** Production Dockerfiles, verified production frontend & backend builds (`npm run build`), `docs/deployment.md` (hosting, managed Postgres, Supabase Storage, prod secrets guide), complete root `README.md`, and `docs/DEMO_SCRIPT.md` (seeded demo accounts + 3-minute live hackathon pitch & workflow walkthrough).
- **FINAL DELIVERY REPORT:** Present verified test summary, build output, known limitations, and exact startup commands.

---

## PART 14: MANDATORY CHECKPOINT REPORT & SUCCESS CRITERIA

### Checkpoint Report Format (Update `PROGRESS.md` + Reply in Hinglish/English)
1. **Checkpoint & Phases Covered** + **Status** (`Completed` / `Partially Completed` / `Blocked`)
2. **Work Completed & Key Decisions** (short simple Hinglish explanation of *why*)
3. **Files Created & Modified**
4. **Dependencies Installed & Environment Status**
5. **Commands & Automated Tests Executed** (actual pass/fail numbers — never fabricated)
6. **Bugs Identified & Fixed** (`docs/BUGS.md` summary)
7. **Known Limitations / Action Needed From Me** (usually just replying `CONTINUE`)

### Project Success Criteria (All 16 Must Pass by Phase 12)
1. Users can register and log in securely via HTTP-only cookies.
2. Organizations can be created and verified by Admin.
3. Donors can publish surplus food with safety details and images.
4. Verified NGOs can discover available food (list, filter, map).
5. Verified NGOs can submit rescue requests.
6. Donors can accept requests atomically.
7. Concurrent duplicate donation claims are strictly prevented (`409 Conflict`).
8. Suitable verified NGOs are recommended with transparent rule-based reasons.
9. Volunteers can be assigned to accepted donations.
10. Volunteer pickup status updates work cleanly.
11. Volunteer delivery status updates work cleanly.
12. Completed deliveries dynamically update real-data Impact Analytics.
13. Backend RBAC & organization-level permissions block unauthorized actions.
14. ESLint, Vitest, RTL, Supertest, and Playwright E2E tests pass.
15. Responsive layouts work across mobile, tablet, laptop, and desktop.
16. The complete end-to-end hackathon demo runs smoothly with zero critical bugs.

---

## PART 15: START NOW

1. Run the **Pre-Flight Check** (`node -v`, `npm -v`, `git --version`, `docker info`) and inspect the workspace.
2. If Docker Desktop is running and checks pass, immediately execute **CHECKPOINT 1 (Phases 1, 2, and 3)** end-to-end without stopping early.
3. Update `PROGRESS.md`, present the **Checkpoint 1 Report**, and wait for my **`CONTINUE`** instruction.
