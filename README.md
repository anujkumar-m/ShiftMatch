# ShiftMatch — Part-Time Job Finder Portal

ShiftMatch is a full-stack, location-based **part-time job finder portal** built to help students, freelancers, and flexible job seekers (**Workers**) easily find nearby part-time, shift-based, weekend, hourly, and daily-wage work, while enabling local businesses and individual hirers (**Employers**) to post part-time openings and manage hiring—backed by **TrustShield** verification, **Brevo** email OTP authentication, **Supabase Storage**, and **Administrator** moderation.

---

## Key Features

### For Part-Time Job Seekers (Workers)
- **Location-Based Part-Time Job Discovery**: Find part-time, weekend, hourly, and shift-based jobs near you by keyword, category, state/district/city, radius (`2dsphere` geospatial queries), and pay range, with an interactive map view (Leaflet).
- **Worker Profile & Qualifications**: Manage skills, experience, expected part-time pay, preferred categories/employment types, and category-specific credentials.
- **Real-Time Availability & Calendar**: Set recurring weekly time windows, timezone, shift preferences, immediate joining status, and unavailable dates that fit around studies or other commitments.
- **Applications & Interview Tracking**: Apply to part-time openings, track statuses (`pending`, `reviewed`, `shortlisted`, `interview_scheduled`, `selected`, `rejected`, `withdrawn`, `completed`), and view scheduled interview details.
- **Shifts, Attendance & Earnings**: Check in and check out of scheduled part-time shifts with backend-calculated hours, track payment records, submit reviews for completed engagements, and bookmark saved jobs.

### For Part-Time Employers & Hirers
- **Business Profile & TrustShield Verification**: Supports formal companies as well as local shops, cafes, restaurants, households, event organizers, and individual hirers without forcing GSTIN for informal employers.
- **Part-Time Job Posting & Lifecycle Management**: Create, preview, publish, pause, edit, mark filled, or close part-time listings with cascading state/district/city/pincode selection.
- **Applicant & Hiring Pipeline**: View applicant details, shortlist candidates, schedule interviews, select part-time workers (automatically creating engagements while respecting vacancy limits), schedule shifts, and record payment updates.

### Security & Platform Operations
- **Authentication & Session Management**: HTTP-only cookie JWT authentication (`accessToken`, rotating `refreshToken`), CSRF double-submit protection, session expiry handling, and multi-device logout (`/api/auth/logout-all`).
- **Pre-Submit Email OTP**: Brevo transactional email OTP verification before account registration and onboarding submission.
- **Private Document Storage**: Supabase Storage for verification documents, resumes, and profile files with owner/admin-only access via `/api/files/private`.
- **Real-Time Messaging & Notifications**: Socket.IO + REST messaging and notifications.
- **Admin Dashboard & Analytics**: Live MongoDB aggregation analytics, user management, TrustShield verification review with document inspection, job/review moderation, category CRUD, reports, and dispute resolution.

---

## Technologies Used

- **Frontend**: React 19, Vite, React Router, Axios, SWR, React Hook Form, Recharts, Leaflet / React-Leaflet, Lucide React, Socket.IO Client
- **Backend**: Node.js (20+), Express.js, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS, Express Rate Limit, Multer, Socket.IO
- **Database & Storage**: MongoDB (Atlas / Local with `2dsphere` geospatial indexes), Supabase Storage (private document bucket)
- **Email & Location Services**: Brevo Transactional Email API (OTP verification), India Post Pincode API, OpenStreetMap Nominatim, Countries/Districts datasets

---

## Project Structure

```text
shiftmatch/
├── frontend/                 # React 19 + Vite SPA
│   ├── public/               # Static public assets
│   ├── src/
│   │   ├── components/       # UI, discovery, OTP, onboarding, and workspace managers
│   │   ├── context/          # AuthContext & JWT session expiry tracking
│   │   ├── data/             # Workspace navigation and category metadata
│   │   ├── pages/            # Public, Auth, Jobs, Role, and Workspace pages
│   │   ├── routes/           # Role-protected route guards
│   │   └── services/         # Axios client, auth, location, and workspace services
│   ├── vercel.json
│   └── vite.config.js
│
├── backend/                  # Node.js + Express + MongoDB API
│   ├── src/
│   │   ├── config/           # Env validation, MongoDB pooling, Cloudinary
│   │   ├── constants/        # Roles, job categories, hiring & governance enums
│   │   ├── controllers/      # Route handlers
│   │   ├── middleware/       # Auth, RBAC, CSRF, rate limiting, NoSQL sanitization, uploads
│   │   ├── models/           # Mongoose schemas & indexes
│   │   ├── routes/           # REST API routes
│   │   ├── services/         # Business logic, Brevo email, Supabase storage, matching
│   │   ├── sockets/          # Socket.IO real-time messaging & notifications
│   │   ├── utils/            # Security, token, cookie, error, and response helpers
│   │   └── validators/       # Zod request validation schemas
│   └── package.json
│
└── README.md
```

---

## Environment Configuration

### Backend (`backend/.env` from `backend/.env.example`)

```env
PORT=5000
NODE_ENV=development

CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string

JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

COOKIE_SECURE=false
COOKIE_SAME_SITE=lax

# Supabase Storage (Private bucket)
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SUPABASE_STORAGE_BUCKET=shiftmatch-uploads

# Brevo Transactional Email (OTP)
BREVO_API_KEY=your_brevo_api_key
BREVO_API_URL=https://api.brevo.com/v3/smtp/email
BREVO_SENDER_EMAIL=your_verified_sender_email
BREVO_SENDER_NAME=ShiftMatch

# Location APIs
LOCATION_COUNTRIES_API_URL=https://countriesnow.space/api/v0.1/countries
LOCATION_DISTRICTS_API_URL=https://raw.githubusercontent.com/sab99r/Indian-States-And-Districts/master/states-and-districts.json
LOCATION_PINCODE_API_URL=https://api.postalpincode.in
LOCATION_NOMINATIM_API_URL=https://nominatim.openstreetmap.org
```

### Frontend (`frontend/.env` from `frontend/.env.example`)

```env
VITE_API_BASE_URL=http://localhost:5000
VITE_LOCATION_API_PATH=/api/locations
```

---

## Local Development

```bash
# 1. Backend
cd backend
npm install
npm run dev

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Production Deployment

### Vercel (Frontend) + Render / Railway (Backend)

1. **Backend (Render / Railway / VPS)**:
   - Root directory: `backend`
   - Start command: `npm start` (`node src/server.js`)
   - Health check path: `/api/health` and `/api/health/db`
   - Set `NODE_ENV=production`, `CLIENT_URL=https://your-frontend.vercel.app`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=none` (if frontend and backend are on different domains).
2. **Frontend (Vercel)**:
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - `frontend/vercel.json` handles SPA rewrites (`/(.*) -> /index.html`).
   - Set `VITE_API_BASE_URL=https://your-backend-domain.com` and `VITE_LOCATION_API_PATH=/api/locations`.

---

## Troubleshooting

- **Brevo `401 unauthorized` IP error**: Add your server IP or deactivate **Authorized IPs** for API keys in Brevo (`Security → Authorised IPs`).
- **Cross-domain auth cookies not persisting in production**: Ensure `CLIENT_URL` matches the exact frontend origin (no trailing slash), `COOKIE_SECURE=true`, and `COOKIE_SAME_SITE=none` over HTTPS.
- **File uploads failing (`503`)**: Create a private bucket in Supabase Storage matching `SUPABASE_STORAGE_BUCKET` and set `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`.

---

## Known Limitations

- **External Services Required**: Live OTP emails require a valid `BREVO_API_KEY` (with your server IP authorized or API IP blocking deactivated in Brevo), and private document uploads require a configured Supabase Storage bucket (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
- **Location Lookup Dependency**: State, district, city, and pincode suggestions rely on external public APIs (`raw.githubusercontent.com`, `api.postalpincode.in`, `nominatim.openstreetmap.org`).
- **Payment Tracking Only**: ShiftMatch records and tracks payment statuses (`pending`, `paid`, `partially_paid`) for transparency; it does not process live financial transfers or hold funds in escrow.
- **Manual Document Verification**: Automated document verification with DigiLocker or government portals is not included; currently, verification relies on manual administrator review and approval.

---

## Screenshots & Demonstration

- **Live Application**: [https://shiftmatch-hub.vercel.app](https://shiftmatch-hub.vercel.app)
- **Repository**: [https://github.com/anujkumar-m/ShiftMatch.git](https://github.com/anujkumar-m/ShiftMatch.git)

### Sample Login Credentials

Password for all accounts: `Password123`

| Role | Email | Name |
| --- | --- | --- |
| Worker | `worker@shiftmatch.demo` | Aarav Sharma |
| Employer | `employer@shiftmatch.demo` | The Daily Table |
| Worker + Employer | `both@shiftmatch.demo` | Riya Patel |
| Admin | `admin@shiftmatch.demo` | ShiftMatch Admin |

### 1. Landing Page
![ShiftMatch Landing Page](./screenshots/01-landing-page.png)

### 2. Registration with Brevo Email OTP Authentication
![Registration with Brevo OTP](./screenshots/02-register-otp.png)

### 3. Worker Job Discovery & Cascading Location Filters
![Worker Job Discovery](./screenshots/03-worker-jobs.png)

### 4. Worker Dashboard Overview
![Worker Dashboard](./screenshots/04-worker-dashboard.png)

### 5. Worker Real-Time Availability
![Worker Availability](./screenshots/05-worker-availability.png)

### 6. Employer TrustShield Verification Form
![Employer Verification](./screenshots/06-employer-verification.png)

### 7. Administrator Verification Requests
![Admin Verification Requests](./screenshots/07-admin-verifications.png)

---

## AI Development Experience (Code0)

The **Code0 VS Code Extension** was used as an engineering assistant during development, with all generated code independently reviewed, tested, and verified:

1. **Authentication, RBAC & Session Expiry**
   - **How Code0 helped**: Assisted in structuring HTTP-only cookie JWT middleware, rotating refresh tokens, and multi-device session revocation (`/api/auth/logout-all`).
   - **Independent verification**: Tested login, token refresh, session listing, and `401` rejection after `logout-all` against MongoDB.
   - **Outcome**: Secure role-based authentication (`worker`, `employer`, `admin`) with automatic client-side session expiry redirects.

2. **Brevo Email OTP & Onboarding Gate**
   - **How Code0 helped**: Helped design the `OtpChallenge` TTL schema, Brevo transactional API integration, and the form-only `OnboardingGate` component.
   - **Independent verification**: Tested `POST /api/auth/otp/send`, invalid vs. valid `POST /api/auth/otp/verify`, and verified `emailVerified: true` on registration, plus resolved Brevo IP authorization (`401`) and modal focus retention while typing.
   - **Outcome**: Verified email OTP flow before form submission and strict onboarding enforcement.

3. **Cascading Location Proxy & Geospatial Job Discovery**
   - **How Code0 helped**: Assisted in moving location APIs into `.env`, building the backend `/api/locations` proxy with caching, and ranking prefix matches.
   - **Independent verification**: Tested `/api/locations/states`, `/api/locations/districts`, and `/api/locations/pincode/:pincode` responses across multiple Indian states (including full 32-district Tamil Nadu and 75-district Uttar Pradesh lists).
   - **Outcome**: Reliable, non-hardcoded State -> District -> City/Pincode selection without browser CORS/rate-limit issues.

4. **Production Build Optimization & Security Hardening**
   - **How Code0 helped**: Helped configure Vite `manualChunks` code splitting, MongoDB connection pooling (`minPoolSize`, `maxPoolSize`, `socketTimeoutMS`), and Supabase Storage private file access.
   - **Independent verification**: Ran `npm run build` (reducing main `index.js` from `504 kB` to `87.78 kB` with zero warnings) and verified `/api/health` and `/api/health/db` endpoints.
   - **Outcome**: Clean, production-ready MERN codebase ready for deployment on Vercel and Render/Railway.
