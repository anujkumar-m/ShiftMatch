# ShiftMatch Backend Testing Guide

## Test Suites

1. **Stage 2–7 Modular Suites (`node --test`)**:
   - `tests/auth.test.js` — Registration, login, JWT expiry, refresh rotation & reuse revocation, role switching, RBAC, suspended accounts, password reset.
   - `tests/stage3.test.js` — Worker & Employer profiles, informal employers, private file uploads, executable blocking, IDOR on private files, TrustShield verification.
   - `tests/stage4.test.js` — Categories, job CRUD, ownership, status transitions, filtering, sorting, pagination, geospatial nearby, bookmarks.
   - `tests/stage5.test.js` — Full 12-step hiring, interview, engagement, shift, and attendance workflow.
   - `tests/stage6.test.js` — Payment records, completed-engagement reviews, Socket.IO authentication & room authorization, notifications & deduplication.
   - `tests/stage7.test.js` — Weighted matching, mandatory requirement exclusion, radius/privacy, reports, disputes, admin moderation & analytics.
2. **Stage 8 Integration & Security Audit (`vitest` + `supertest`)**:
   - `tests/stage8.integration.test.js` — Uses a separate `shiftmatch_test` database, testing Guest/Worker/Employer/Dual/Admin RBAC, all 8 IDOR scenarios, NoSQL injection sanitization, and end-to-end flows.

## Running Tests

```bash
cd backend
npm test
npm run test:integration
```

## Test Database Configuration

- Ensure `MONGODB_URI` is set in `backend/.env`.
- `npm run test:integration` automatically switches the target database to `shiftmatch_test` and cleans up its collections in `afterAll`.
- Every test suite uses unique `RUN_ID` prefixes and cleans up all test records in `after` / `afterAll`.
