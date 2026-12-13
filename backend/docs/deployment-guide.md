# ShiftMatch Backend Production & Deployment Guide

## Prerequisites
- Node.js `>= 20.0.0`
- MongoDB Atlas or self-hosted MongoDB replica set
- Cloudinary account (optional; falls back to local `uploads/` storage when unconfigured)

## Production Environment Variables

Configure `.env` (never commit `.env` to git):
- `NODE_ENV=production`
- `PORT=5000`
- `CLIENT_URL=https://your-frontend-domain.com` (exact origin; no wildcard `*`)
- `MONGODB_URI=mongodb+srv://...`
- `JWT_ACCESS_SECRET=<64-char-random-hex>`
- `JWT_REFRESH_SECRET=<64-char-random-hex>`
- `COOKIE_SECURE=true` (required over HTTPS)
- `COOKIE_SAME_SITE=none` (if frontend and backend are on different domains over HTTPS; `lax` if same-site)

## Startup Commands

```bash
cd backend
npm ci --omit=dev
npm start
```

## MongoDB Collections & Indexes
- `users`: unique `email`, `accountStatus`, `roles`, sparse `phone`
- `sessions`: `user`, unique `tokenHash`, `familyId`, TTL `expiresAt`
- `workerprofiles`: unique `user`, `preferredCategories`, `skills.name`
- `employerprofiles`: unique `user`, `2dsphere` `location`, `employerType`, `businessCategory`
- `verifications`: `user`, `employerProfile`, `status`
- `jobcategories`: unique `name`, unique `slug`, `status`
- `jobs`: unique `slug`, `2dsphere` `coordinates`, compound `{ status, moderationStatus, isDeleted, createdAt }`, text index
- `jobbookmarks`: unique compound `{ worker, job }`
- `jobapplications`: partial unique `{ job, worker }` (excluding `withdrawn`)
- `interviews`, `engagements` (unique `application`), `shifts` (`{ worker, shiftDate }`), `attendances` (unique `shift`)
- `paymentrecords` (`{ worker, createdAt }`, `{ employer, createdAt }`), `reviews` (unique `{ engagement, reviewer }`)
- `conversations` (`{ participants, lastActivity }`), `messages` (`{ conversation, createdAt }`)
- `notifications` (`{ user, isRead, createdAt }`, sparse unique `{ user, dedupeKey }`)
- `reports`, `disputes`, `auditlogs`

## Production Readiness Checklist
- Graceful shutdown on `SIGINT`/`SIGTERM` closing HTTP server & MongoDB connection
- `helmet()` security headers, `apiRateLimiter`, `csrfProtection`, `sanitizeInput` (NoSQL operator stripping)
- Production 500 error message sanitization (no stack trace or internal DB error leakage)
- Health probes: `GET /api/health` and `GET /api/health/db`
