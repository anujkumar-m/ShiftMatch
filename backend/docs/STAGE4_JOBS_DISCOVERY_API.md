# ShiftMatch Stage 4 APIs: Categories, Job Posting, Discovery & Bookmarks

## Part A – Job Categories (`/api/categories`)

16 seeded categories (`Delivery and Logistics`, `Driving and Transportation`, `Construction and Labour`, `Retail and Sales`, `Food and Hospitality`, `Cleaning and Housekeeping`, `Security`, `Healthcare Support`, `Education and Tutoring`, `Office and Administration`, `IT and Technology`, `Freelance and Creative`, `Events and Promotions`, `Manufacturing`, `Agriculture`, `Home Services`).

- `GET /api/categories` — List all active categories.
- `GET /api/categories/:id` — Get category by ID or slug.

---

## Part B & C – Job Management (`/api/jobs`)

Employers must have an `EmployerProfile` before posting jobs. Employer identity is always derived from the authenticated session (`req.user._id`), never from the request body.

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/jobs` | Employer | Create a new job posting (`active` or `draft`). |
| `PUT` | `/api/jobs/:jobId` | Employer owner | Update job details. |
| `PATCH` | `/api/jobs/:jobId/status` | Employer owner | Update status (`draft`, `active`, `paused`, `filled`, `closed`). |
| `DELETE` | `/api/jobs/:jobId` | Employer owner | Soft-delete/deactivate job (`isDeleted: true`, `status: 'closed'`). |
| `GET` | `/api/jobs/employer/my-jobs` | Employer | Paginated list of the employer's own non-deleted jobs. |

### Sample Request: `POST /api/jobs`
```json
{
  "title": "Cafe Barista",
  "description": "Prepare coffee and assist customers during morning shifts.",
  "category": "food-and-hospitality",
  "employmentType": "Shift-based",
  "requiredSkills": ["Customer Service", "Espresso"],
  "openings": 2,
  "paymentAmount": 900,
  "paymentType": "day",
  "currency": "INR",
  "location": {
    "city": "Mumbai",
    "state": "Maharashtra",
    "label": "Bandra West, Mumbai"
  },
  "coordinates": {
    "latitude": 19.0596,
    "longitude": 72.8295
  },
  "workSchedule": {
    "shiftType": "Morning shift",
    "hoursPerDay": 8
  }
}
```

---

## Part D & E – Public Job Discovery (`/api/jobs`)

Draft, paused, closed, filled, rejected, deleted, and expired jobs are excluded from all public discovery endpoints.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/jobs` | Filterable, sortable, paginated job discovery. |
| `GET` | `/api/jobs/featured` | Featured active jobs. |
| `GET` | `/api/jobs/recent` | Most recently posted active jobs. |
| `GET` | `/api/jobs/nearby?lat=19.0596&lng=72.8295&distanceKm=10` | Geospatial `2dsphere` radius search sorted by distance. |
| `GET` | `/api/jobs/category/:categoryId` | Active jobs in a specific category (ID or slug). |
| `GET` | `/api/jobs/:jobId` | Single job details. |

### Supported Query Parameters on `GET /api/jobs`
- `q` / `keyword`, `title`, `category` (ID or slug), `location`, `employmentType`
- `minPay`, `maxPay`, `paymentType`
- `experience` (`entry`, `intermediate`, `experienced`, `any`)
- `skills` (comma-separated)
- `shiftType`, `startDate`
- `lat`, `lng`, `distanceKm` (default `25`)
- `sort`: `newest` | `payment_desc` | `payment_asc` | `distance`
- `page` (default `1`), `limit` (default `10`, max `50`)

### Sample Response: `GET /api/jobs?location=Mumbai&sort=payment_desc&page=1&limit=10`
```json
{
  "success": true,
  "message": "Jobs retrieved",
  "data": {
    "jobs": [
      {
        "id": "675c...",
        "title": "Cafe Barista",
        "category": { "id": "675b...", "name": "Food and Hospitality", "slug": "food-and-hospitality" },
        "employmentType": "Shift-based",
        "paymentAmount": 900,
        "paymentType": "day",
        "currency": "INR",
        "location": { "city": "Mumbai", "state": "Maharashtra", "label": "Bandra West, Mumbai" },
        "coordinates": { "longitude": 72.8295, "latitude": 19.0596 },
        "status": "active"
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 10,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

---

## Part F – Bookmarks (Worker Only)

- `POST /api/jobs/:jobId/bookmark` — Bookmark an active job (`409` if already bookmarked).
- `DELETE /api/jobs/:jobId/bookmark` — Remove bookmark.
- `GET /api/workers/me/bookmarks` — List paginated bookmarked jobs for the authenticated worker.
