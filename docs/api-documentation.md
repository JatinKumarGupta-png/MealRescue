# MealRescue — REST API Documentation & OpenAPI 3.0 Specification

**Base URL:** `/api/v1`  
**Auth Transport:** HTTP-only cookies (`mealrescue_access_token`, `mealrescue_refresh_token`)  
**CSRF Requirement:** All `POST`, `PUT`, `PATCH`, `DELETE` requests MUST include `X-Requested-With: MealRescue` and originate from the allowed `CLIENT_URL`.

---

## Standardized Response Format

```json
{
  "success": true,
  "message": "Human readable summary",
  "data": {},
  "meta": null,
  "errors": null
}
```

---

## Endpoint Summary

| Module | Method & Path | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/v1/health` | Public | API & PostgreSQL connectivity status |
| **Auth** | `POST /api/v1/auth/register` | Public (no `ADMIN`) | Register Donor, NGO, or Volunteer + issue cookies |
| **Auth** | `POST /api/v1/auth/login` | Public | Login + issue HTTP-only cookies |
| **Auth** | `POST /api/v1/auth/refresh` | Cookie | Rotate JWT access & refresh cookies |
| **Auth** | `POST /api/v1/auth/logout` | Public | Clear auth cookies |
| **Auth** | `GET /api/v1/auth/me` | Authenticated | Current user + memberships + volunteer profile |
| **Users** | `GET /api/v1/users/me`, `PATCH /api/v1/users/me` | Authenticated | Read/update profile |
| **Users** | `GET /api/v1/users/volunteer-profile`, `PUT /api/v1/users/volunteer-profile` | `VOLUNTEER` | Manage vehicle, capacity & availability |
| **Users** | `GET /api/v1/users/volunteers/available` | `NGO`, `DONOR`, `ADMIN` | List active available volunteers |
| **Organizations** | `GET /api/v1/organizations/geocode?q=...` | Authenticated | Nominatim address lookup |
| **Organizations** | `GET /api/v1/organizations/mine`, `POST /api/v1/organizations` | `DONOR`, `NGO` | List/create organization (`NGO` starts `PENDING`) |
| **Organizations** | `GET /api/v1/organizations/:id`, `PATCH /api/v1/organizations/:id` | Member / Admin | Read/update organization |
| **Organizations** | `POST /api/v1/organizations/:id/verification-doc` | `NGO` Member | Upload PDF/JPEG/PNG verification doc |
| **Organizations** | `GET / POST /api/v1/organizations/:id/members` | Org Member / Owner | List/add organization members |
| **Listings** | `GET /api/v1/listings` | Public | Search & filter available surplus food |
| **Listings** | `GET /api/v1/listings/mine`, `POST /api/v1/listings` | `DONOR` | List org listings / publish with safety confirm & images |
| **Listings** | `GET /api/v1/listings/:id`, `PATCH /api/v1/listings/:id` | Public / `DONOR` Member | Get or edit listing |
| **Listings** | `PATCH /api/v1/listings/:id/cancel` | `DONOR` Member / `ADMIN` | Cancel listing & cascade open requests |
| **Listings** | `POST /api/v1/listings/:id/safety-reports` | Authenticated | Report food safety concern |
| **Matching** | `GET /api/v1/matching/listings/:listingId/ngos` | `DONOR`, `ADMIN` | Ranked verified NGOs with score & `reasons[]` |
| **Matching** | `GET /api/v1/matching/ngos/recommended-listings` | `NGO` (Verified) | Ranked available food listings with `reasons[]` |
| **Requests** | `GET /api/v1/requests`, `POST /api/v1/requests` | `DONOR`, `NGO`, `ADMIN` / `NGO` | List or submit rescue request (`VERIFIED` NGO only) |
| **Requests** | `PATCH /api/v1/requests/:id/accept` | `DONOR` Member | Atomic claim transaction (`409` on race/unavailable) |
| **Requests** | `PATCH /api/v1/requests/:id/reject` | `DONOR` Member | Reject pending rescue request |
| **Requests** | `PATCH /api/v1/requests/:id/cancel` | `NGO` Member | Cancel pending rescue request |
| **Pickups** | `GET /api/v1/pickups`, `GET /api/v1/pickups/:id` | Scoped Auth | List/view pickup assignments |
| **Pickups** | `POST /api/v1/pickups` | `NGO`, `DONOR`, `ADMIN` | Assign available volunteer to `ACCEPTED` request |
| **Pickups** | `PATCH /api/v1/pickups/:id/acknowledge` | Assigned `VOLUNTEER` | Acknowledge assignment |
| **Pickups** | `PATCH /api/v1/pickups/:id/status` | Volunteer / Org / Admin | Transition `PICKED_UP`, `DELIVERED`, `FAILED`, `CANCELLED` |
| **Notifications** | `GET /api/v1/notifications` | Authenticated | List notifications + `unreadCount` |
| **Notifications** | `PATCH /api/v1/notifications/:id/read`, `PATCH /api/v1/notifications/read-all` | Authenticated | Mark notifications read |
| **Impact** | `GET /api/v1/impact/summary` | Public | Dynamic stats strictly from `DELIVERED` records |
| **Impact** | `GET /api/v1/impact/my` | Authenticated | Role/organization-specific real impact |
| **Admin** | `GET /api/v1/admin/organizations`, `PATCH /api/v1/admin/organizations/:id/verify` | `ADMIN` | Review and verify/reject NGOs |
| **Admin** | `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/:id/status` | `ADMIN` | Suspend/reactivate accounts |
| **Admin** | `GET /api/v1/admin/safety-reports`, `PATCH /api/v1/admin/safety-reports/:id` | `ADMIN` | Review/resolve safety reports |
| **Admin** | `GET /api/v1/admin/audit-logs` | `ADMIN` | View persistent audit trail |

---

## OpenAPI 3.0.3 Specification

```yaml
openapi: 3.0.3
info:
  title: MealRescue REST API
  version: 1.0.0
  description: Smart Food Rescue & Distribution Platform API
servers:
  - url: http://localhost:5000/api/v1
    description: Local backend server (proxied via Vite at /api/v1)
components:
  securitySchemes:
    cookieAuth:
      type: apiKey
      in: cookie
      name: mealrescue_access_token
    csrfHeader:
      type: apiKey
      in: header
      name: X-Requested-With
paths:
  /health:
    get:
      summary: Health & DB connectivity check
      responses:
        '200':
          description: Healthy
  /auth/register:
    post:
      summary: Register DONOR, NGO, or VOLUNTEER (ADMIN strictly forbidden)
      security:
        - csrfHeader: []
      responses:
        '201': { description: Created }
        '403': { description: Admin registration forbidden or CSRF invalid }
        '409': { description: Email already exists }
  /auth/login:
    post:
      summary: Authenticate and set HTTP-only JWT cookies
      security:
        - csrfHeader: []
      responses:
        '200': { description: Authenticated }
        '401': { description: Invalid credentials }
  /listings:
    get:
      summary: Search and filter available food listings
      responses:
        '200': { description: List of matching listings }
    post:
      summary: Publish surplus food listing (DONOR org member)
      security:
        - cookieAuth: []
        - csrfHeader: []
      responses:
        '201': { description: Listing created }
        '422': { description: Missing safety confirmation or past deadline }
  /requests:
    post:
      summary: Submit rescue request (VERIFIED NGO only)
      security:
        - cookieAuth: []
        - csrfHeader: []
      responses:
        '201': { description: Request submitted }
        '403': { description: NGO not verified }
        '409': { description: Duplicate active request or listing unavailable }
  /requests/{id}/accept:
    patch:
      summary: Atomically accept rescue request and reserve listing
      security:
        - cookieAuth: []
        - csrfHeader: []
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: string, format: uuid }
      responses:
        '200': { description: Accepted and reserved }
        '409': { description: Listing already claimed or expired }
  /pickups/{id}/status:
    patch:
      summary: Update pickup lifecycle status (PICKED_UP, DELIVERED, FAILED, CANCELLED)
      security:
        - cookieAuth: []
        - csrfHeader: []
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: string, format: uuid }
      responses:
        '200': { description: Status updated }
        '400': { description: Invalid status transition }
  /impact/summary:
    get:
      summary: Real-time platform impact aggregated strictly from DELIVERED rescues
      responses:
        '200': { description: Dynamic impact summary }
```
