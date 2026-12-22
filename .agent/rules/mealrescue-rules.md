# MealRescue — Workspace Engineering Rules

Always enforce these non-negotiable rules across every file, command, and phase.

## 1. Module System & Code Style
- **Backend ESM Strictness:** `apps/backend` uses `"type": "module"`. ALWAYS include explicit `.js` extensions on all relative imports (e.g., `import authService from './auth.service.js'`). NEVER use `require()` or `module.exports`.
- **Clean Modular Monolith:** Keep feature logic inside `apps/backend/src/modules/<feature>/` (`*.routes.js`, `*.controller.js`, `*.service.js`, `*.validator.js`). Keep cross-cutting adapters (Prisma, storage, geocoding, cron, logger) in `src/shared/`. Never put business logic directly inside route handlers.
- **Zero Scope Creep:** Do NOT introduce microservices, Kubernetes, Redis, or external AI/ML APIs.

## 2. Database, Prisma & Concurrency
- **Atomic Claims:** Accepting a `RescueRequest` MUST run inside `prisma.$transaction()` using an atomic conditional `updateMany` where `id = listingId`, `status = 'AVAILABLE'`, and `pickupDeadline > now`. If `count === 0`, roll back and throw `409 Conflict`. Reject all competing `PENDING` requests for that listing inside the same transaction.
- **Separate Lifecycles:** Keep `FoodListing`, `RescueRequest`, and `PickupAssignment` statuses strictly independent and validate every state transition in the service layer.
- **Real Data Only:** Always compute impact metrics dynamically from `DELIVERED` records. Never hardcode stats or certify food as "guaranteed safe".

## 3. Security & Environment Safety
- **Auth Stack:** Use `bcryptjs` (12 rounds) — never native `argon2`. Store JWT access/refresh tokens in HTTP-only cookies (`SameSite=Lax`). Use Vite dev proxy (`/api` and `/uploads` -> `http://localhost:5000`) for same-site local cookie behavior.
- **Modern CSRF:** Enforce `X-Requested-With: MealRescue` header check + strict CORS allowlist + `Origin` validation. NEVER install deprecated `csurf`.
- **Backend Authorization:** Enforce RBAC and `OrganizationMember` ownership checks on the backend for every protected route. Strictly forbid `ADMIN` self-registration.
- **Env Protection:** Validate all backend env vars at startup with Zod. NEVER overwrite existing `.env`, `.env.local`, or `.env.test` files, and NEVER print secret values in logs or chat.

## 4. Non-Interactive Terminal & Testing Discipline
- **No Watch Mode:** ALWAYS run non-interactive test commands (`npx vitest run`). NEVER run interactive prompts or `vitest` watch mode in the agent terminal.
- **No Hanging Servers:** Never leave `npm run dev` running in the foreground during test runs. Use Supertest for API tests and `webServer` config in `playwright.config.js` for E2E tests.
- **Isolated Test DB & Honesty:** Run backend tests strictly against `mealrescue_test` (`apps/backend/.env.test`). Never skip, delete, or weaken failing assertions. Never report a test or build as passed without actually executing it.
- **Zero External Blockers:** Default to `STORAGE_PROVIDER=local` (with Supabase adapter ready) and mock Nominatim geocoding in automated tests.

## 5. Progress & Communication
- Update root `PROGRESS.md` after completing every phase and log/close bugs in `docs/BUGS.md`.
- Keep all code, comments, and `docs/` files in clean English; explain checkpoint summaries and trade-offs to the user in simple Hinglish.
