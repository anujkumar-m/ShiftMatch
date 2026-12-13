# ShiftMatch — Part-Time & Shift-Based Job Finder Platform

ShiftMatch is a full-stack, location-based job marketplace built to connect part-time, shift-based, hourly, daily-wage, and flexible job seekers (**Workers**) with local businesses and individual hirers (**Employers**), backed by **TrustShield** verification and **Administrator** moderation.

---

## Key Features

### For Part-Time & Shift Workers
- **Location-Based Job Discovery**: Search part-time, hourly, weekend, daily-wage, and shift-based opportunities by keyword, category, state/district/city, radius (`2dsphere` geospatial queries), and pay range, with interactive map view (Leaflet).
- **Worker Profile & Qualifications**: Manage skills, experience, expected pay, preferred job categories/employment types, and category-specific credentials (driving licence, security, healthcare, trade).
- **Real-Time Availability & Calendar**: Set weekly recurring time windows, timezone, shift preferences, immediate joining status, and specific unavailable dates.
- **Applications & Interview Tracking**: Apply to jobs, track application statuses (`pending`, `reviewed`, `shortlisted`, `interview_scheduled`, `selected`, `rejected`, `withdrawn`, `completed`), and view scheduled interview details.
- **Shifts, Attendance & Earnings**: Check in and check out of scheduled shifts with backend-calculated hours, view payment tracking records, submit reviews for completed engagements, and manage saved jobs.

### For Employers & Hirers
- **Business Profile & TrustShield Verification**: Supports formal companies as well as small shops, restaurants, households, event organizers, and individual hirers without forcing GSTIN for informal employers.
- **Job Posting & Lifecycle Management**: Create, preview, publish, pause, edit, mark filled, or close part-time and shift listings with cascading location selection.
- **Applicant & Hiring Pipeline**: View applicant details, shortlist candidates, schedule interviews, select applicants (automatically creating engagements while respecting vacancy limits), schedule shifts, and record payment updates.

### Platform Moderation & Real-Time Features
- **Role-Based Access Control (RBAC)**: Cookie-based JWT authentication with rotating refresh tokens, dual-role accounts (`worker` + `employer` role switching), and protected admin routes.
- **Messaging & Notifications**: Real-time notifications and messaging powered by Socket.IO and REST APIs.
- **Admin Dashboard & Analytics**: Live MongoDB aggregation analytics, user management, TrustShield verification review, job/review moderation, category management, reports, and dispute resolution.

---

## Project Structure

```text
shiftmatch/
├── frontend/                 # React + Vite frontend application
│   ├── src/
│   │   ├── components/       # Shared UI, job discovery, location, and workspace managers
│   │   ├── context/          # AuthContext & session state
│   │   ├── data/             # Workspace navigation and static reference data
│   │   ├── pages/            # Public, Auth, Jobs, Role, and Workspace pages
│   │   ├── routes/           # Role-protected route guards
│   │   └── services/         # Axios API client, auth, location, and workspace services
│   └── package.json
│
├── backend/                  # Node.js + Express + MongoDB backend API
│   ├── src/
│   │   ├── config/           # Environment validation, MongoDB connection, Cloudinary
│   │   ├── constants/        # Roles, job categories, hiring & governance enums
│   │   ├── controllers/      # Route handlers
│   │   ├── middleware/       # Auth, RBAC, rate limiting, Zod validation, file uploads
│   │   ├── models/           # Mongoose schemas (User, WorkerProfile, EmployerProfile, Job, etc.)
│   │   ├── routes/           # REST API route definitions
│   │   ├── scripts/          # Database seed script
│   │   ├── services/         # Business logic & smart matching engine
│   │   ├── sockets/          # Socket.IO real-time messaging & notifications
│   │   ├── utils/            # Security, token, error, and response utilities
│   │   └── validators/       # Zod request validation schemas
│   ├── docs/                 # API, integration, and testing documentation
│   ├── tests/                # Stage-by-stage automated test suites
│   └── package.json
│
└── README.md
```

---

## Tech Stack

- **Frontend**: React 19, Vite, React Router, Axios, SWR, React Hook Form, Recharts, Leaflet / React-Leaflet, Lucide Icons, Socket.IO Client
- **Backend**: Node.js (20+), Express.js, MongoDB & Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Zod, Helmet, CORS, Socket.IO, Multer / Cloudinary

---

## Getting Started

### Prerequisites
- Node.js `>= 20.0.0`
- MongoDB (Local instance or MongoDB Atlas)

### 1. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` from `backend/.env.example`:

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
```

*(Optional: configure `CLOUDINARY_*` for cloud file storage and `EMAIL_*` for SMTP email delivery.)*

Start the backend development server:

```bash
npm run dev
```

Optional — seed sample marketplace data:

```bash
npm run seed
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Ensure `frontend/.env` points to the backend API:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Start the frontend development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Available Scripts

### Backend (`backend/`)
- `npm run dev` — Run API server with Nodemon
- `npm start` — Run API server in production mode
- `npm run seed` — Seed initial categories and sample accounts/jobs
- `npm test` — Run backend test suites (`auth`, `stage3`–`stage7`)
- `npm run test:integration` — Run Stage 8 Vitest integration suite

### Frontend (`frontend/`)
- `npm run dev` — Start Vite dev server
- `npm run build` — Build production bundle
- `npm start` — Preview production build
