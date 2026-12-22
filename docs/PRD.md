# MealRescue — Product Requirements Document (PRD)

**Project Name:** MealRescue  
**Tagline:** Save Food. Serve People. Reduce Waste.  
**Version:** 1.0 (MVP)  
**Target Architecture:** npm Workspaces Monorepo + Modular Monolith Backend + PostgreSQL (Prisma ORM)

---

## 1. Problem Statement
Every day, college canteens, restaurants, and hostels generate safe, edible surplus food that gets discarded due to lack of fast coordination, trust/verification mechanisms, and last-mile volunteer logistics. Simultaneously, verified NGOs and shelters struggle to discover nearby surplus meals in time before spoilage, and lack transparent capacity matching or delivery tracking.

**MealRescue** bridges this gap by providing a verified, real-time food rescue and distribution platform connecting **Donors** (`CANTEEN`, `RESTAURANT`, `HOSTEL`), **Verified NGOs**, **Volunteers**, and **Platform Administrators**, with deterministic smart matching, atomic double-claim prevention, food safety reporting, and real-data impact tracking.

---

## 2. User Roles & Permissions Matrix

| Role | Registration | Core Capabilities | Strict Restrictions |
| :--- | :--- | :--- | :--- |
| **DONOR** (`CANTEEN` / `RESTAURANT` / `HOSTEL`) | Self-register | Manage donor org profile & coordinates; create/edit/cancel `FoodListing` with images & safety confirmation; view incoming `RescueRequest`s; atomically accept 1 request or reject requests; view donation history & donor analytics. | Cannot self-approve NGOs; cannot modify listings owned by other organizations; cannot submit NGO rescue requests. |
| **NGO** | Self-register | Manage NGO org profile (`capacityMeals`, `isAvailable`, coordinates); upload verification docs; discover nearby `AVAILABLE` food (list, filter, map, smart match); submit `RescueRequest`; assign volunteers to accepted requests; view history. | **Only `VERIFIED` NGOs** can submit rescue requests; cannot claim already `RESERVED` listings; cannot self-verify. |
| **VOLUNTEER** | Self-register | Manage volunteer profile (`vehicleType`, `maxCapacityKg`, `isAvailable`, coordinates); view assigned `PickupAssignment` tasks; acknowledge assignment; update status (`PICKED_UP`, `DELIVERED`, or `FAILED` with reason); view task history. | Cannot accept/reject NGO rescue requests; cannot modify unassigned tasks. |
| **ADMIN** | **Seeded only** (`seed.js`) | Manage users (suspend/reactivate); approve/reject NGO & org verifications with audit log; monitor orgs, listings, donations; review/resolve `FoodSafetyReport`s; view platform-wide real-data analytics & `AuditLog`. | **Self-registration as `ADMIN` is strictly forbidden** via public auth endpoints. |

---

## 3. Functional Requirements

### 3.1 Authentication & Security
- **FR-1:** Users register with email, password (`bcryptjs`, 12 rounds), name, phone, and role (`DONOR`, `NGO`, `VOLUNTEER`). Public registration with `role = 'ADMIN'` MUST be rejected (`403` or `400`).
- **FR-2:** Login issues short-lived JWT Access Token and Refresh Token stored in HTTP-only cookies (`SameSite=Lax`, `Secure` in production).
- **FR-3:** Refresh endpoint rotates/re-issues access tokens securely; Logout clears auth cookies.
- **FR-4:** CSRF protection enforced via `X-Requested-With: MealRescue` custom header + strict CORS allowlist + `Origin` validation.
- **FR-5:** Backend enforces RBAC and `OrganizationMember` ownership on every protected endpoint.

### 3.2 Organization, Verification & Volunteer Management
- **FR-6:** Donors and NGOs create and manage their `Organization` record (name, type, description, address, city, lat/lng, contactPhone, capacityMeals, isAvailable) and `OrganizationMember` memberships (`OWNER`, `MANAGER`, `STAFF`).
- **FR-7:** NGOs upload verification documents (PDF/JPEG/PNG, max 5MB) via `storage.service.js` (`local` default, `supabase` optional). Status starts as `PENDING`.
- **FR-8:** Admins review pending NGOs and update `verificationStatus` to `VERIFIED` or `REJECTED`, writing an `AuditLog` entry and notifying the NGO.
- **FR-9:** Volunteers manage `VolunteerProfile` (`vehicleType`, `maxCapacityKg`, `isAvailable`, optional `organizationId`, `currentLat`, `currentLng`).

### 3.3 Food Listings & Food Safety
- **FR-10:** Authorized Donor org members create `FoodListing` with title, description, category (`COOKED_MEALS`, `PACKAGED`, `BAKERY`, `PRODUCE`, `BEVERAGES`, `OTHER`), quantity, unit (`KG`, `TRAYS`, `BOXES`, `PORTIONS`, `LITERS`), `estimatedMeals`, `preparedAt`, `pickupDeadline` (must be future), `storageInstructions`, `allergenInfo`, `donorConfirmedSafety === true`, pickup address/coords, and up to multiple images (JPEG/PNG/WEBP, max 5MB each).
- **FR-11:** Listings expire automatically when `pickupDeadline < now` via lazy checks on reads/requests AND a 5-minute `node-cron` background job (disabled in `NODE_ENV=test`).
- **FR-12:** Any authenticated user can submit a `FoodSafetyReport` on a listing; Admins review and resolve (`REVIEWED`, `RESOLVED`, `DISMISSED`) with audit trail. The platform NEVER automatically certifies food as safe.

### 3.4 Smart Matching & Atomic Rescue Requests
- **FR-13:** Deterministic rule-based Smart Matching (`0–100` score) evaluates eligible NGOs (`verificationStatus === 'VERIFIED'` AND `isAvailable === true`) using:
  1. Geographical distance (Haversine km).
  2. NGO `capacityMeals` vs. `listing.estimatedMeals`.
  3. Pickup deadline feasibility (remaining time vs. travel buffer).
  4. Verification & availability eligibility gate.
  Returns ranked recommendations with transparent `reasons[]`.
- **FR-14:** Verified NGOs submit `RescueRequest` on `AVAILABLE` non-expired listings (preventing duplicate active requests by the same NGO on the same listing).
- **FR-15:** Donor accepts one `PENDING` request inside `prisma.$transaction()` using an atomic conditional `updateMany` (`id = listingId AND status = 'AVAILABLE' AND pickupDeadline > now`). If `count === 0`, abort and return `409 Conflict`. All competing `PENDING` requests for that listing are marked `REJECTED` in the same transaction.

### 3.5 Pickup, Delivery, Notifications & Impact Analytics
- **FR-16:** Authorized NGO/Donor/Admin assigns an available Volunteer to an `ACCEPTED` request (`PickupAssignment` created with `ASSIGNED`).
- **FR-17:** Volunteer acknowledges assignment, transitions to `PICKED_UP` (updates assignment & listing), then `DELIVERED` (updates assignment & listing) or `FAILED` (with `failureReason`).
- **FR-18:** In-app `Notification` records are created on key events (request submitted, accepted/rejected, volunteer assigned, picked up, delivered, NGO verified/rejected, safety report).
- **FR-19:** Impact Analytics endpoints aggregate **strictly from real `DELIVERED` records** (total meals rescued, kg/items rescued, completed rescues, active donors/NGOs/volunteers, category breakdown). Zero hardcoded stats.

---

## 4. Non-Functional Requirements
- **NFR-1 Performance:** API responses under 300ms for standard queries; indexed PostgreSQL columns on status, coords/city, foreign keys.
- **NFR-2 Concurrency & Data Integrity:** Zero double-claims under concurrent `Promise.all` acceptance attempts via atomic DB conditional updates inside transactions.
- **NFR-3 Security:** 15 mandatory security controls (bcryptjs 12 rounds, HTTP-only cookies, CSRF header + Origin, helmet, CORS, rate limiting, Zod validation, MIME/size upload checks, RBAC, org membership checks, audit logs).
- **NFR-4 Usability & Responsiveness:** Responsive across mobile, tablet, laptop, and desktop; loading skeletons, error alerts, empty states, and Leaflet/OSM maps with manual pin-drop fallback.
- **NFR-5 Maintainability & Testability:** Strict ESM backend modular monolith, isolated `mealrescue_test` DB, automated unit/component/API/concurrency/E2E tests.

---

## 5. Core User Journeys
1. **Donor Rescue Flow:** Register as Donor -> Create/update Org with Bhopal location -> Publish `FoodListing` with safety confirmation & photo -> Receive NGO request -> Accept 1 request atomically -> Track pickup to `DELIVERED`.
2. **NGO Rescue Flow:** Register as NGO -> Create Org & upload verification doc -> Wait for Admin `VERIFIED` -> Browse map/smart recommendations -> Submit `RescueRequest` -> Once accepted, assign Volunteer -> Track delivery -> View updated Impact.
3. **Volunteer Delivery Flow:** Register as Volunteer -> Set availability & capacity -> View assigned pickup with pickup/delivery map pins -> Acknowledge -> Mark `PICKED_UP` -> Mark `DELIVERED`.
4. **Admin Governance Flow:** Log in with seeded Admin -> Verify pending NGO -> Monitor listings & resolve safety report -> Inspect audit logs & real platform analytics.

---

## 6. Scope Boundaries

### MVP (In Scope)
- Single-claim entire listing workflow (`AVAILABLE -> RESERVED -> PICKED_UP -> DELIVERED`)
- 4 roles (`DONOR`, `NGO`, `VOLUNTEER`, `ADMIN`) with RBAC & `OrganizationMember`
- Local file storage adapter (`local`) + Supabase Storage adapter (`supabase`) ready via config
- Leaflet + OpenStreetMap + Nominatim geocoding adapter (rate-limit safe + pin-drop fallback)
- Deterministic `0–100` Smart Matching Engine with `reasons[]`
- In-app notifications & persistent `AuditLog`
- Real-data Impact Analytics

### Future Scope (Post-MVP)
- Partial-quantity / multi-NGO split claims on a single large listing
- Real-time WebSockets / push notifications / SMS alerts
- Turn-by-turn live GPS volunteer telemetry
- Multi-language UI localization

### Strictly Out of Scope for MVP
- Microservices architecture or Kubernetes orchestration
- Redis caching/queues
- External AI/ML APIs or LLM matching
- Automated food safety certification guarantees

---

## 7. Acceptance Criteria & Milestones
- **Milestone 1 (Checkpoint 1 — Phases 1–3):** PRD, architecture, monorepo setup, auto `.env`, Docker Postgres (`mealrescue` + `mealrescue_test`), Prisma schema (11 entities), migrations, Bhopal seed data, and DB tests passing.
- **Milestone 2 (Checkpoint 2 — Phases 4–9):** All backend modules + security controls + unit/Supertest/concurrency tests + core frontend pages + RTL tests passing.
- **Milestone 3 (Checkpoint 3 — Phases 10–12):** Complete dashboards, Leaflet maps, real-data impact page, OpenAPI docs, Playwright E2E suite passing, CI workflow, production builds, and Hackathon Demo Script.
