# ShiftMatch Stage 7 APIs: Smart Matching, Geolocation, Governance & Admin Management

## Part A & B – Smart Job Matching & Geolocation (`/api/matching`)

All match scores (0–100) are calculated strictly on the backend using:
- **Availability**: 30%
- **Distance**: 25%
- **Skills**: 25%
- **Pay Preference**: 10%
- **Experience**: 10%

Jobs requiring licences or certifications the worker does not possess are excluded before scoring. Coordinate searches validate `lat` (-90..90), `lng` (-180..180), and `radius` (1..200 km). Worker recommendations expose only public profile fields (no home address or private documents).

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/matching/jobs` | Worker | Scored job recommendations (`?lat=&lng=&radius=&limit=`). |
| `GET` | `/api/matching/workers?jobId=<id>` | Employer owner | Scored worker recommendations for the employer's job. |
| `GET` | `/api/matching/recommendations` | Worker or Employer | Unified recommendations based on active role. |

---

## Part C – TrustShield Verification Administration (`/api/admin/verifications`)

All admin endpoints require `authenticate`, `requireActiveAccount`, and `authorizeRoles('admin')`. Sensitive actions are recorded in `AuditLog`. Administrators cannot approve or reject their own verification requests.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/admin/verifications` | List verification queue. |
| `GET` | `/api/admin/verifications/:verificationId` | Get verification request & history. |
| `PATCH` | `/api/admin/verifications/:verificationId/approve` | Approve verification & update employer badge. |
| `PATCH` | `/api/admin/verifications/:verificationId/reject` | Reject verification & record comments. |

---

## Part D & E – Reports & Disputes

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/reports` | Authenticated user | Report a user, job, employer, worker, review, or conversation. |
| `GET` | `/api/reports/me` | Authenticated user | List reports submitted by the current user. |
| `GET` | `/api/admin/reports` | Admin | List all reports. |
| `GET` | `/api/admin/reports/:reportId` | Admin | View report details. |
| `PATCH` | `/api/admin/reports/:reportId` | Admin | Update report status & resolution. |
| `POST` | `/api/engagements/:engagementId/disputes` | Engagement participant | Raise an engagement dispute. |
| `GET` | `/api/disputes/:disputeId` | Dispute participant or Admin | View dispute details. |
| `GET` | `/api/admin/disputes` | Admin | List all disputes. |
| `PATCH` | `/api/admin/disputes/:disputeId` | Admin | Update dispute status & resolution. |

---

## Part F & G – Platform Administration (`/api/admin`)

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/admin/dashboard` | Admin profile + aggregated platform statistics. |
| `GET` | `/api/admin/analytics` | Aggregation pipeline metrics (users, workers, employers, active jobs, applications, engagements, payments, pending verifications, reports, disputes). |
| `GET` | `/api/admin/users` | List users (filterable by `role`, `accountStatus`). |
| `GET` | `/api/admin/users/:userId` | Get user details. |
| `PATCH` | `/api/admin/users/:userId/status` | Suspend, deactivate, or reactivate a user (blocks self-suspension, revokes sessions). |
| `GET` | `/api/admin/workers` | List worker profiles (public-safe fields). |
| `GET` | `/api/admin/employers` | List employer profiles. |
| `GET` | `/api/admin/jobs` | List jobs for moderation. |
| `PATCH` | `/api/admin/jobs/:jobId/moderate` | Approve, flag, or reject a job. |
| `POST` | `/api/admin/categories` | Create a job category. |
| `PUT` | `/api/admin/categories/:categoryId` | Update a job category. |
| `PATCH` | `/api/admin/categories/:categoryId/status` | Activate or deactivate a category. |
| `GET` | `/api/admin/reviews` | List reviews for moderation. |
| `PATCH` | `/api/admin/reviews/:reviewId/moderate` | Moderate review status (`published`, `hidden`, `flagged`, `removed`). |
