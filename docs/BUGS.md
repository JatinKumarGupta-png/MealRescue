# MealRescue — Bug & Issue Tracker

Structured for GitHub Issues. Follow the **10-Step Bug-Fix Protocol** for every defect encountered:
1. Reproduce error
2. Read full stack trace
3. Identify affected module
4. Classify layer (FE / BE / DB / Config)
5. Find root cause
6. Apply smallest reliable fix
7. Add/update regression test
8. Re-run failed test
9. Run related suite
10. Verify full feature

---

## Bug Log Template
```markdown
### [BUG-XXX] Short Descriptive Title
- **Status:** Open | Fixed | Verified
- **Severity:** Critical | High | Medium | Low
- **Layer:** Frontend | Backend | Database | Config | E2E
- **Module / File:** `path/to/file`
- **Observed Behavior:** What failed and exact error message.
- **Root Cause:** Why it happened.
- **Fix Applied:** Smallest reliable change made.
- **Regression Test:** Test file & test case verifying the fix.
```

---

## Tracked Bugs

### [BUG-001] Stale `listing.status` in `PATCH /api/v1/pickups/:id/status` response
- **Status:** Verified
- **Severity:** Medium
- **Layer:** Backend
- **Module / File:** `apps/backend/src/modules/pickups/pickups.service.js`
- **Observed Behavior:** `PATCH /api/v1/pickups/:id/status` returned `pickup.listing.status = 'RESERVED'` instead of `'PICKED_UP'` when transitioning a pickup to `PICKED_UP`.
- **Root Cause:** `tx.pickupAssignment.update(..., { include: pickupInclude })` executed before `tx.foodListing.update(...)` inside the transaction, returning the pre-update listing status.
- **Fix Applied:** Moved `tx.foodListing.update(...)` ahead of `tx.pickupAssignment.update(..., { include: pickupInclude })` inside `prisma.$transaction()`.
- **Regression Test:** `apps/backend/tests/pickups-impact.test.js` (`completes end-to-end pickup -> delivery and dynamically updates real Impact Analytics`).

### [BUG-002] `CreateListingForm` default `pickupDeadline` used UTC instead of local time for `datetime-local`
- **Status:** Verified
- **Severity:** High
- **Layer:** Frontend
- **Module / File:** `apps/frontend/src/features/listings/CreateListingForm.jsx`
- **Observed Behavior:** Submitting the create listing form with the pre-filled default deadline failed with `422 Pickup deadline must be in the future` in non-UTC timezones (e.g. IST `UTC+05:30`).
- **Root Cause:** `new Date(...).toISOString().slice(0, 16)` formatted UTC time into an HTML `<input type="datetime-local">`, which interprets the string in the browser's local timezone (making +4h UTC appear 1.5h in the past in IST).
- **Fix Applied:** Added `toLocalDateTimeInput(date)` subtracting `date.getTimezoneOffset() * 60000` before `.toISOString().slice(0, 16)`.
- **Regression Test:** `tests/e2e/food-donation.spec.js` and `tests/e2e/donation-workflow.spec.js`.
