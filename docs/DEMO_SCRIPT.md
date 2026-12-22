# MealRescue — Hackathon Live Demo Script (3 Minutes)

**Tagline:** *Save Food. Serve People. Reduce Waste.*

---

## 1. Seeded Demo Accounts (Bhopal Dataset)
*(All demo accounts share password: `MealRescue@2026`)*

| Role | Email | Organization / Profile |
| :--- | :--- | :--- |
| **Admin** | `admin@mealrescue.org` | Platform Administrator |
| **Donor (Canteen)** | `canteen@manit.ac.in` | MANIT Central Canteen (Link Road No. 3, Bhopal) |
| **Donor (Restaurant)** | `kitchen@bhopalbistro.in` | Bhopal Bistro & Kitchen (MP Nagar, Bhopal) |
| **NGO (Verified 1)** | `coordinator@annadaanbhopal.org` | Bhopal Annadaan Foundation (Arera Colony, 200 meals/day) |
| **NGO (Verified 2)** | `ops@hopeservebhopal.org` | HopeServe Community Kitchen (TT Nagar, 120 meals/day) |
| **NGO (Pending)** | `intake@nayasavera.org` | Naya Savera Shelter (Kolar Road — blocked until Admin verifies) |
| **Volunteer 1** | `rohan.volunteer@mealrescue.org` | Rohan Verma (Motorbike, 25 kg max) |
| **Volunteer 2** | `ananya.volunteer@mealrescue.org` | Ananya Sharma (Car, 60 kg max) |

---

## 2. Startup Commands Before Demo
```bash
docker compose up -d
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## 3. 3-Minute Live Walkthrough

### Minute 0:00 – 0:30 | Problem & Live Impact Landing Page
- Open `/` (Landing Page).
- Highlight the **real-time database-backed impact metrics** (zero hardcoded numbers) and the three-sided rescue loop: **Donors -> Verified NGOs -> Volunteers**.

### Minute 0:30 – 1:15 | Donor Publishes Surplus Food with Safety Details
- Log in as **`canteen@manit.ac.in`**.
- Open **Donor Dashboard** -> publish a surplus meal batch (e.g., *"Hostel Dinner Pulao — 60 meals"*), pin location on the **Leaflet Map**, upload food image, fill storage instructions & allergens, and check the mandatory safety confirmation checkbox.

### Minute 1:15 – 2:00 | Verified NGO Discovery, Smart Match & Atomic Claim
- Open an incognito window -> log in as **`coordinator@annadaanbhopal.org`** (Verified NGO).
- Show **Discover Food** (`/listings`) with **List / Map toggle** (Bhopal Leaflet map pins).
- Open **Requests** (`/requests`) -> show the **Deterministic Smart Match Score (0–100)** with transparent `reasons[]` (*distance in km, meal capacity check, pickup window feasibility*) and click **Request Rescue**.
- Switch back to Donor -> click **Accept** on the incoming request. Explain that `prisma.$transaction()` uses an atomic conditional `updateMany` so two NGOs can **never** double-claim the same food (`409 Conflict` for competing requests).

### Minute 2:00 – 2:45 | Volunteer Pickup, Delivery & Live Impact Update
- In the NGO window, assign **Rohan Verma** (`rohan.volunteer@mealrescue.org`) to the accepted request.
- Log in as **Volunteer** -> show pickup & drop-off pins on the **Leaflet Map** -> click **Acknowledge** -> **Mark Picked Up** -> **Mark Delivered**.
- Open **Impact** (`/impact`) -> show `Meals Rescued` and `Completed Rescues` incremented dynamically from the real `DELIVERED` record!

### Minute 2:45 – 3:00 | Governance & Security Recap
- Briefly show **Admin Console** (`admin@mealrescue.org`) with `Naya Savera Shelter` (`PENDING` verification), `FoodSafetyReport` review, and persistent `AuditLog`.
