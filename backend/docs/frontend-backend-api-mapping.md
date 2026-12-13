# Frontend–Backend API Mapping

This document maps the existing React + Vite frontend (`frontend/src/`) to the ShiftMatch Express backend (`backend/src/`).

## Contract Fixes Applied During Stage 8 Audit

1. **Envelope Unwrapping**: Backend returns `{ success, message, data: { ... } }`. Updated `frontend/src/services/api.js`, `frontend/src/services/authService.js`, and `frontend/src/services/dashboardService.js` to unwrap `response.data.data`.
2. **Automatic Refresh Interceptor**: Added a 401 retry-once interceptor in `frontend/src/services/api.js` calling `POST /api/auth/refresh` before emitting `shiftmatch:session-expired`.
3. **Job Field Normalization**: Added `normalizeJob()` in `frontend/src/services/api.js` to map backend `Job` fields (`paymentAmount`, `paymentType`, `employmentType`, `location.label`, `employerProfile.employerName`, `requiredSkills`) to the frontend card/detail shape (`pay`, `basis`, `type`, `location`, `company`, `skills`).
4. **Email Verification Mapping**: Mapped `verify-otp` in `frontend/src/services/authService.js` to `POST /api/auth/verify-email` (`{ token }`).

---

## Feature-by-Feature Endpoint Mapping

| Frontend Feature / Page | Backend Endpoint | Method | Required Role | Request Format | Response Format (`data`) | Ownership / Rules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Login (`AuthPages.jsx`) | `/api/auth/login` | `POST` | Public | `{ identifier, password, rememberMe }` | `{ user }` + HTTP-only cookies | Active account required | Integrated |
| Register (`AuthPages.jsx`) | `/api/auth/register` | `POST` | Public | `{ name, email, mobile, password, role }` | `{ user }` | Blocks `admin` role | Integrated |
| Session Check (`AuthContext.jsx`) | `/api/auth/me` | `GET` | Authenticated | Cookie `accessToken` | `{ user }` | Active account required | Integrated |
| Token Refresh (`api.js`) | `/api/auth/refresh` | `POST` | Cookie | Cookie `refreshToken` | `{ user }` + rotated cookies | Reuse detection | Integrated |
| Logout (`AuthContext.jsx`) | `/api/auth/logout` | `POST` | Authenticated | Cookie `refreshToken` | `{}` | Revokes DB session | Integrated |
| Role Switch (`ChooseRole`) | `/api/auth/active-role` | `PATCH` | Authenticated | `{ activeRole }` | `{ user }` + updated cookie | Role must be in `user.roles` | Integrated |
| Public Jobs (`JobsPage.jsx`) | `/api/jobs` | `GET` | Public / Worker | Query params (`q`, `location`, `minPay`, `sort`, `page`, `limit`) | `{ jobs, pagination }` | Excludes draft/paused/expired/deleted | Integrated |
| Job Details (`JobDetails`) | `/api/jobs/:jobId` | `GET` | Public / Owner | Path param `jobId` | `{ job }` | Drafts visible to owner/admin only | Integrated |
| Categories (`Categories`) | `/api/categories` | `GET` | Public | — | `{ categories }` | Active categories only | Integrated |
| Worker Dashboard (`dashboardService.js`) | `/api/workers/me` | `GET` | `worker` | Cookie | `{ profile }` | Owner only | Integrated |
| Worker Bookmarks | `/api/workers/me/bookmarks` | `GET` | `worker` | Query `page`, `limit` | `{ bookmarks, pagination }` | Owner only | Backend Ready |
| Worker Applications | `/api/workers/me/applications` | `GET` | `worker` | Query `status`, `page`, `limit` | `{ applications, pagination }` | Owner only | Backend Ready |
| Apply for Job | `/api/jobs/:jobId/apply` | `POST` | `worker` | `{ applicationMessage, relevantSkills }` | `{ application }` | Prevents duplicates; checks quals | Backend Ready |
| Worker Shifts & Attendance | `/api/workers/me/shifts`, `/api/shifts/:id/check-in`, `/check-out` | `GET` / `POST` | `worker` | `{ locationConfirmation, notes }` | `{ shifts }` / `{ attendance }` | Assigned worker only | Backend Ready |
| Employer Dashboard (`dashboardService.js`) | `/api/employers/me` | `GET` | `employer` | Cookie | `{ profile }` | Owner only | Integrated |
| Post / Manage Jobs | `/api/jobs`, `/api/jobs/employer/my-jobs`, `/api/jobs/:id` | `POST` / `GET` / `PUT` / `DELETE` | `employer` | Job JSON | `{ job }` / `{ jobs, pagination }` | Employer owner only | Backend Ready |
| Employer Applicants & Interviews | `/api/jobs/:jobId/applications`, `/api/applications/:id/status`, `/interviews` | `GET` / `PATCH` / `POST` | `employer` | `{ status, note }` / interview JSON | `{ application, engagement }` | Job owner only; checks `openings` | Backend Ready |
| Payment Records | `/api/engagements/:id/payments`, `/api/workers/me/payments`, `/api/employers/me/payments` | `POST` / `GET` / `PATCH` | `employer` / `worker` | `{ amount, paymentMethod, status }` | `{ payment }` / `{ payments }` | Engagement participants only | Backend Ready |
| Reviews | `/api/engagements/:id/reviews`, `/api/users/:id/reviews` | `POST` / `GET` | Participant / Public | `{ rating, comment }` | `{ review }` / `{ averageRating, reviews }` | Completed engagement only | Backend Ready |
| Messaging (REST + Socket.IO) | `/api/conversations`, `/api/conversations/:id/messages` | `POST` / `GET` / `PATCH` | Participant | `{ recipientId }` / `{ content }` | `{ conversation }` / `{ messages }` | Participants only | Backend Ready |
| Notifications | `/api/notifications`, `/read`, `/read-all` | `GET` / `PATCH` / `DELETE` | Owner | — | `{ notifications, unreadCount }` | Owner only | Backend Ready |
| Admin Dashboard & Management | `/api/admin/dashboard`, `/analytics`, `/users`, `/verifications`, `/jobs`, `/categories`, `/reports`, `/disputes` | `GET` / `POST` / `PUT` / `PATCH` | `admin` | Admin payloads | Aggregated stats & records | `admin` role + audit log | Integrated |
