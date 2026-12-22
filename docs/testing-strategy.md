# MealRescue — Testing Strategy

## 1. Testing Pyramid

1. **Unit Tests (Vitest):**
   - Pure domain logic without network/DB side effects (e.g. `scoreListingNgoMatch` deterministic scoring & `reasons[]`, Haversine distance).
2. **Backend Integration & Concurrency Tests (Vitest + Supertest + Isolated `mealrescue_test` DB):**
   - Tests run against PostgreSQL `mealrescue_test` configured via `apps/backend/.env.test`.
   - Covers: DB constraints & partial unique index, CSRF header/Origin enforcement, `ADMIN` self-registration block, HTTP-only cookies & refresh, RBAC & `OrganizationMember` ownership isolation, upload MIME validation, lazy expiration, NGO verification gate, **concurrent `Promise.all` double-claim prevention (`1 x 200`, `1 x 409`)**, pickup transitions, notifications, and dynamic `DELIVERED` impact recalculation.
3. **Frontend Component & Page Tests (Vitest + React Testing Library + jsdom):**
   - Covers form validation, role restrictions (no Admin option in registration), protected route redirects, discovery cards, Smart Match scores, and volunteer pickup controls.
4. **End-to-End Browser Tests (Playwright in `tests/e2e/`):**
   - Starts backend and frontend via `playwright.config.js` `webServer` configuration.
   - `authentication.spec.js`: Registration, login, protected route access, logout.
   - `food-donation.spec.js`: Donor listing publish + search/filter discovery.
   - `donation-workflow.spec.js`: Complete Donor -> NGO -> Volunteer -> Impact flow.

---

## 2. Non-Interactive Commands
- Backend suite: `npm run test:backend`
- Frontend suite: `npm run test:frontend`
- Both workspaces: `npm test`
- ESLint: `npm run lint`
- Playwright E2E: `npm run test:e2e`

---

## 3. External Service Isolation in Tests
- **Geocoding:** `geocoding.service.js` returns deterministic mock Bhopal coordinates when `NODE_ENV=test` so tests never hit OpenStreetMap Nominatim rate limits.
- **Expiration Cron:** `node-cron` background schedule is skipped when `NODE_ENV=test`; lazy expiration is tested directly on read/claim paths.
