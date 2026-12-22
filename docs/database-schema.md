# MealRescue — Database Schema & Entity-Relationship Design

**Database:** PostgreSQL 16  
**ORM:** Prisma ORM  
**Core Entities:** 11  

---

## 1. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    User ||--o{ OrganizationMember : "belongs to"
    Organization ||--o{ OrganizationMember : "has members"
    User ||--o| VolunteerProfile : "has profile"
    Organization ||--o{ VolunteerProfile : "affiliates"
    User ||--o{ Organization : "verifies"

    Organization ||--o{ FoodListing : "donates"
    User ||--o{ FoodListing : "creates"
    FoodListing ||--o{ FoodImage : "has images"
    FoodListing ||--o{ RescueRequest : "receives"
    FoodListing ||--o{ PickupAssignment : "scheduled for"
    FoodListing ||--o{ FoodSafetyReport : "reported via"

    Organization ||--o{ RescueRequest : "requests"
    User ||--o{ RescueRequest : "submits / reviews"
    RescueRequest ||--o| PickupAssignment : "fulfills"

    User ||--o{ PickupAssignment : "volunteers / assigns"
    User ||--o{ FoodSafetyReport : "reports / resolves"
    User ||--o{ Notification : "receives"
    User ||--o{ AuditLog : "performs"
```

---

## 2. Core Entities Summary

| # | Entity | Primary Key | Key Constraints & Indexes |
| :--- | :--- | :--- | :--- |
| 1 | `User` | `id` (UUID) | `email` (`@unique`), index on `(role, isActive)` |
| 2 | `Organization` | `id` (UUID) | Indexes on `(type, verificationStatus, isAvailable)`, `(city)`, `(latitude, longitude)` |
| 3 | `OrganizationMember` | `id` (UUID) | `@@unique([userId, organizationId])` |
| 4 | `VolunteerProfile` | `id` (UUID) | `userId` (`@unique`), index on `(isAvailable)` |
| 5 | `FoodListing` | `id` (UUID) | Indexes on `(status, pickupDeadline)`, `(donorOrgId)`, `(category)`, `(latitude, longitude)` |
| 6 | `FoodImage` | `id` (UUID) | Index on `(listingId, sortOrder)` |
| 7 | `RescueRequest` | `id` (UUID) | Indexes on `(listingId, status)`, `(ngoOrgId, status)`, partial unique index preventing duplicate `PENDING` request per `(listingId, ngoOrgId)` |
| 8 | `PickupAssignment` | `id` (UUID) | `rescueRequestId` (`@unique`), indexes on `(volunteerId, status)`, `(listingId)` |
| 9 | `FoodSafetyReport` | `id` (UUID) | Indexes on `(listingId, status)`, `(status)` |
| 10 | `Notification` | `id` (UUID) | Index on `(userId, isRead, createdAt)` |
| 11 | `AuditLog` | `id` (UUID) | Indexes on `(entityType, entityId)`, `(actorId, createdAt)`, `(action)` |

---

## 3. Lifecycle Enums & Allowed Transitions

### `FoodListingStatus`
`AVAILABLE` -> `RESERVED` -> `PICKED_UP` -> `DELIVERED`  
(or `AVAILABLE` -> `EXPIRED` / `CANCELLED`; `RESERVED` -> `CANCELLED`)

### `RescueRequestStatus`
`PENDING` -> `ACCEPTED` | `REJECTED` | `CANCELLED`

### `PickupStatus`
`ASSIGNED` -> `PICKED_UP` -> `DELIVERED` | `FAILED` | `CANCELLED`

---

## 4. Concurrency & Integrity Guarantees
- **Atomic Claim Transaction:** Accepting a `RescueRequest` executes inside `prisma.$transaction()` using an atomic conditional `updateMany` (`where: { id: listingId, status: 'AVAILABLE', pickupDeadline: { gt: now } }`). If `count === 0`, the transaction aborts with `409 Conflict`. All competing `PENDING` requests on that listing are atomically marked `REJECTED` in the same transaction.
- **No Duplicate Active Requests:** A PostgreSQL partial unique index (`uq_active_rescue_request`) guarantees at the database layer that the same NGO cannot hold two concurrent `PENDING` requests on the same listing.
