# MealRescue — System Architecture

## 1. Architectural Style
MealRescue follows a **Monorepo (npm workspaces)** layout housing two workspaces:
- `apps/frontend`: React 18+ SPA built with Vite, Tailwind CSS, React Router, Axios, and Leaflet (`react-leaflet`).
- `apps/backend`: Node.js (ESM `"type": "module"`) Express.js **Modular Monolith** backed by PostgreSQL and Prisma ORM.

### Why Modular Monolith?
- Clean module boundaries (`auth`, `users`, `organizations`, `listings`, `matching`, `requests`, `pickups`, `notifications`, `impact`, `admin`) prevent spaghetti code while avoiding microservice network/deployment overhead for an MVP.
- Cross-cutting concerns live strictly in `src/config/`, `src/middlewares/`, `src/shared/`, and `src/utils/`.
- Every backend feature module enforces strict 4-layer separation:
  1. `*.routes.js`: Express route definitions + middleware chain (`authenticate`, `authorize`, `requireOrgMember`, `validate`, `upload`).
  2. `*.validator.js`: Zod schemas for `params`, `query`, and `body`.
  3. `*.controller.js`: Extracts validated request data, delegates to service, returns `ApiResponse`.
  4. `*.service.js`: Business rules, Prisma queries/transactions, state transitions, notifications, and audit logs.

---

## 2. High-Level Request & Security Flow

```mermaid
flowchart LR
    Browser["React SPA (Vite :5173)"] -->|"/api/v1/* + Cookies + X-Requested-With: MealRescue"| ViteProxy["Vite Dev Proxy / Reverse Proxy"]
    ViteProxy --> Express["Express App (:5000)"]
    Express --> Security["Helmet + CORS + Origin/CSRF + Rate Limit"]
    Security --> Auth["JWT Cookie Auth + RBAC + OrgMember Check"]
    Auth --> Zod["Zod Request Validator"]
    Zod --> Module["Feature Module (Controller -> Service)"]
    Module --> Prisma["Prisma ORM"]
    Module --> Storage["storage.service.js (local / supabase)"]
    Module --> Geo["geocoding.service.js (Nominatim + Fallback)"]
    Prisma --> PG[("PostgreSQL (:5432)")]
```

---

## 3. Key Infrastructure & Adapters

### 3.1 Same-Site Auth & CSRF Strategy
- Vite dev server proxies `/api` and `/uploads` to `http://localhost:5000`, eliminating cross-port cookie issues during local development.
- Access & Refresh JWTs are stored in `httpOnly`, `sameSite: 'lax'` cookies (`secure: true` in production).
- State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) require `X-Requested-With: MealRescue` plus strict `Origin`/`Referer` and CORS allowlist checks.

### 3.2 Zero-Blocker Storage Adapter (`src/shared/storage.service.js`)
- Exposes `uploadFile(file, folder)` and `deleteFile(storageKey)`.
- **`local` provider (default):** Saves validated files under `apps/backend/uploads/<folder>/` and serves them via `/uploads/...`.
- **`supabase` provider:** Uploads to Supabase Storage bucket when `STORAGE_PROVIDER=supabase` and credentials are configured.

### 3.3 Geocoding Adapter (`src/shared/geocoding.service.js`)
- Uses OpenStreetMap Nominatim with mandatory custom `User-Agent` header and built-in rate-limit throttling.
- Supports manual lat/lng pin-drop fallback from the frontend Leaflet map so listing/org creation never blocks if geocoding is unavailable.
- Mocked cleanly in automated tests.

### 3.4 Atomic Claim & Expiration Strategy
- **Concurrency Safety:** `RescueRequest` acceptance executes inside `prisma.$transaction()` using `tx.foodListing.updateMany({ where: { id, status: 'AVAILABLE', pickupDeadline: { gt: now } }, data: { status: 'RESERVED' } })`. If `count === 0`, the transaction throws `409 Conflict` and rolls back. Competing `PENDING` requests are updated to `REJECTED` in the same transaction.
- **Expiration:** Lazy expiration checks on reads/claims plus a 5-minute `node-cron` job (`src/shared/expirationCron.js`, skipped when `NODE_ENV === 'test'`).
