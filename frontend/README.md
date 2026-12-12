# ShiftMatch frontend

React, Vite, JavaScript and Tailwind-ready frontend for a job marketplace.

## Setup

Install dependencies with `pnpm install`, then run `pnpm dev`. Use `pnpm build` for a production bundle. Set `VITE_API_BASE_URL` to the origin of the Node/Express backend to enable API requests. The backend must support credentialed CORS and secure HTTP-only cookies.

## Current scope

The public landing page, category navigation, job search, distance and basic filters, sorting, pagination, listing details and account forms are implemented. In the absence of an API, listings come from `src/data/marketplace.js` and are explicitly marked as examples. Authentication submits to the backend when configured and otherwise reports that the service is unavailable; no mock session is created. Worker, employer and administrator workspace previews describe the available areas but do not expose private data or simulate authorized operations.

The provisional account contract uses credentialed cookies and `GET /api/auth/me`, returning `{ user: { id, roles: [...] } }` (or `_id` and `role`), and `POST /api/auth/login`, `/register`, `/verify-otp`, `/forgot-password`, `/reset-password`, and `/logout`. A verified session is required before protected dashboard routes render. Worker, employer and administrator dashboard shells request `GET /api/workers/me`, `/api/employers/me`, and `/api/admin/dashboard` respectively. These contracts must be confirmed against the Express implementation; the authorized flow cannot be verified until that backend is connected. The backend must enforce role and resource permissions for every request.

Location searches are sent to the public OpenStreetMap Nominatim service. Radius filtering uses approximate straight-line distance; the API must provide each listing's public `coordinates: { latitude, longitude }` as numbers. Listings without coordinates are excluded from radius searches. The public Nominatim service has usage limits and is not suitable as a production-scale geocoding backend; use a suitable provider or self-hosted service before launch.

## Routes and project structure

Public routes: `/`, `/jobs`, `/jobs/:id`, `/categories`, `/about`, `/contact`, and `/trust`. Account routes: `/login`, `/register`, `/verify-otp`, `/forgot-password`, `/reset-password`, and `/choose-role`. Protected entry routes: `/worker/dashboard`, `/employer/dashboard`, and `/admin/dashboard`. The `/workspace/:role` and `/workspace/:role/:section` routes are explicitly labelled public previews, not authenticated dashboards.

`src/components` contains shared UI, `src/pages` contains pages, `src/context` manages the session, `src/routes` contains the client-side route guard, `src/services` contains API and location access, and `src/data` contains example listings.

## Implementation report

- **Implemented frontend:** responsive public pages, job discovery with filters, sorting, pagination and OpenStreetMap map view; account forms; and distinct worker, employer and admin workspace previews with navigation, example dashboards, searchable tables, forms, an interactive availability calendar, messaging layouts, verification and example charts. Job posting includes a local, unpublished preview. Role-specific protected dashboard entry points remain fail-closed.
- **Examples only:** listings, profiles, dashboard statistics, chats and records are illustrative. Workspace actions disclose that nothing is saved or sent; there is no mock authentication or simulated backend success.
- **Still incomplete:** the previews are not yet connected to authenticated dashboards or real workflows. Saved jobs, applications, job publishing, attendance, payment records, verification, moderation, real-time messages and notifications, reviews and disputes require backend APIs and client integration. Recommendations need backend-calculated scores. Some requested details and workflows remain to be implemented and validated.
- **API requirements:** `GET /api/jobs`, `GET /api/jobs/:id`, the account and dashboard endpoints listed above, and the additional resource endpoints required by each unfinished workflow. All payloads and responses remain subject to agreement with the backend.
- **Known limitations:** no backend is connected, so authenticated success, session expiry, role switching, protected data access and backend authorization have not been end-to-end tested. Search filters for experience, education, verification, start date and joining depend on structured API fields; entries without matching supplied values are excluded. The job API currently consumes one returned collection; production pagination and consistent structured salary/date fields need backend support. Nominatim is not a production-scale geocoding service.
- **Validation:** the Vite production build and sampled public search, account, role-preview and unauthenticated route checks were run. This is not a complete QA pass or security audit.

API response structures must be coordinated with the backend. Frontend navigation is not authorization; the backend must enforce permissions and ownership on every protected request.
