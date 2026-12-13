# ShiftMatch Backend API Documentation

**Base URL**: `http://localhost:5000/api` (development) or `https://<your-domain>/api` (production).  
**Content-Type**: `application/json` (or `multipart/form-data` for file uploads).  
**Authentication**: HTTP-only cookies (`accessToken`, `refreshToken`) with `withCredentials: true`, or `Authorization: Bearer <accessToken>`.

## Standard Response Envelope

Success:
```json
{ "success": true, "message": "...", "data": {} }
```
Error:
```json
{ "success": false, "message": "...", "errors": [] }
```

## Error Codes
- `400` Bad Request / Validation failed
- `401` Unauthorized (missing, expired, or revoked token)
- `403` Forbidden (insufficient role, inactive/suspended account, or ownership violation)
- `404` Resource not found
- `409` Conflict (duplicate email, bookmark, application, or review)
- `429` Too Many Requests (rate limit exceeded)
- `500` Internal Server Error (sanitized in production)

## Endpoint Modules

- **Health**: `GET /health`, `GET /health/db`
- **Auth (`/auth`)**: `POST /register`, `POST /login`, `POST /logout`, `POST /refresh`, `GET /me`, `POST /forgot-password`, `POST /reset-password`, `POST /verify-email`, `POST /resend-verification`, `PATCH /active-role` (see [AUTH_API.md](./AUTH_API.md))
- **Users (`/users`)**: `GET /me`, `PATCH /me`, `PATCH /me/password`, `PATCH /me/roles`, `DELETE /me`, `GET /:userId/reviews`
- **Workers (`/workers`)**: `GET /me`, `PUT /me`, `PATCH /me/availability`, `POST /me/skills`, `DELETE /me/skills/:skillId`, `POST /me/documents`, `DELETE /me/documents/:documentId`, `GET /me/bookmarks`, `GET /me/applications`, `GET /me/interviews`, `GET /me/shifts`, `GET /me/attendance`, `GET /me/payments`, `GET /me/reviews`, `GET /:id` (public)
- **Employers (`/employers`)**: `POST /`, `GET /me`, `PUT /me`, `PATCH /me/location`, `POST /me/documents`, `GET /me/applications`, `GET /me/interviews`, `GET /me/shifts`, `GET /me/attendance`, `GET /me/payments`, `GET /me/reviews`, `GET /:id` (public), `GET /:id/jobs`
- **Categories (`/categories`)**: `GET /`, `GET /:id`
- **Jobs (`/jobs`)**: `GET /`, `POST /`, `GET /featured`, `GET /recent`, `GET /nearby`, `GET /category/:categoryId`, `GET /employer/my-jobs`, `GET /:jobId`, `PUT /:jobId`, `PATCH /:jobId/status`, `DELETE /:jobId`, `POST /:jobId/bookmark`, `DELETE /:jobId/bookmark`, `POST /:jobId/apply`, `GET /:jobId/applications` (see [STAGE4_JOBS_DISCOVERY_API.md](./STAGE4_JOBS_DISCOVERY_API.md))
- **Applications, Interviews, Engagements, Shifts & Attendance**: `/applications/:id`, `/withdraw`, `/status`, `/notes`, `/interviews`, `/interviews/:id`, `/engagements/:id/shifts`, `/shifts/:id`, `/check-in`, `/check-out` (see [STAGE5_HIRING_WORKFLOW_API.md](./STAGE5_HIRING_WORKFLOW_API.md))
- **Payments, Reviews, Conversations & Notifications**: `/engagements/:id/payments`, `/payments/:id`, `/payments/:id/status`, `/engagements/:id/reviews`, `/conversations`, `/notifications` (see [STAGE6_PAYMENTS_REVIEWS_MESSAGING_API.md](./STAGE6_PAYMENTS_REVIEWS_MESSAGING_API.md))
- **Matching, Reports, Disputes & Admin**: `/matching/jobs`, `/matching/workers`, `/matching/recommendations`, `/reports`, `/engagements/:id/disputes`, `/disputes/:id`, `/admin/*` (see [STAGE7_MATCHING_ADMIN_API.md](./STAGE7_MATCHING_ADMIN_API.md))
- **Private Files**: `GET /files/private?key=<fileKey>` (owner or admin only)
