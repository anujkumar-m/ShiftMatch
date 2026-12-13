# ShiftMatch Stage 5 APIs: Applications, Interviews, Engagements, Shifts & Attendance

## Part A–C – Job Applications

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/jobs/:jobId/apply` | Worker | Apply to an active, non-expired job (validates qualifications, prevents duplicates). |
| `GET` | `/api/workers/me/applications` | Worker | List the worker's own applications. |
| `GET` | `/api/employers/me/applications` | Employer | List applications across all jobs owned by the employer. |
| `GET` | `/api/jobs/:jobId/applications` | Employer owner | List applications for a specific job owned by the employer. |
| `GET` | `/api/applications/:applicationId` | Worker owner / Employer owner / Admin | View application details (`employerNotes` hidden from workers). |
| `PATCH` | `/api/applications/:applicationId/withdraw` | Worker owner | Withdraw application (`pending`, `reviewed`, `shortlisted`, `interview_scheduled`). |
| `PATCH` | `/api/applications/:applicationId/status` | Employer owner | Transition status (`reviewed`, `shortlisted`, `interview_scheduled`, `accepted`, `rejected`, `completed`). Accepting enforces `job.openings` and creates an `Engagement`. |
| `PATCH` | `/api/applications/:applicationId/notes` | Employer owner | Save private `employerNotes`. |

---

## Part D – Interviews

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/applications/:applicationId/interviews` | Employer owner | Schedule an interview (`in_person`, `phone`, `video`); updates application to `interview_scheduled`. |
| `GET` | `/api/workers/me/interviews` | Worker | List scheduled interviews for the worker. |
| `GET` | `/api/employers/me/interviews` | Employer | List interviews scheduled by the employer. |
| `PATCH` | `/api/interviews/:interviewId` | Employer owner | Reschedule, complete, cancel, or update notes. |

---

## Part E & F – Engagements & Shifts

When an application is `accepted`, an `Engagement` is created idempotently (unique per `application`).

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/engagements/:engagementId/shifts` | Employer owner | Schedule a shift (computes `expectedHours`, prevents overlapping shifts on same date). |
| `GET` | `/api/engagements/:engagementId/shifts` | Engagement Worker or Employer | List shifts for an engagement. |
| `PUT` | `/api/shifts/:shiftId` | Employer owner | Update shift date, timings, break, status, or notes. |
| `DELETE` | `/api/shifts/:shiftId` | Employer owner | Delete a `scheduled` shift. |
| `GET` | `/api/workers/me/shifts` | Worker | List all shifts assigned to the worker. |
| `GET` | `/api/employers/me/shifts` | Employer | List all shifts scheduled by the employer. |

---

## Part G – Attendance

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/shifts/:shiftId/check-in` | Assigned Worker | Check in to a `scheduled` shift; respects `locationConfirmation.consented`. |
| `POST` | `/api/shifts/:shiftId/check-out` | Assigned Worker | Check out after check-in; backend computes `recordedHours` minus `breakDuration` and marks shift `completed`. |
| `GET` | `/api/workers/me/attendance` | Worker | List worker's attendance records. |
| `GET` | `/api/employers/me/attendance` | Employer | List attendance records for employer's shifts. |
