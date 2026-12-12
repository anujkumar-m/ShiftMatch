# ShiftMatch Backend (Stage 1)

Modular Node.js + Express + MongoDB backend for **ShiftMatch**, a location-based, multi-category job marketplace connecting workers and employers.

## Prerequisites

- **Node.js** `>= 20.0.0` (verified on v22.18.0)
- **npm** `>= 10`
- **MongoDB** (local MongoDB instance or MongoDB Atlas cluster)

## Installation

```bash
cd backend
npm install
```

## Environment Setup

Copy `.env.example` to `.env` and fill in your environment values:

```bash
cp .env.example .env
```

Key variables:
- `PORT` — Server port (default: `5000`)
- `NODE_ENV` — `development`, `test`, or `production`
- `CLIENT_URL` — Allowed frontend origin for credentialed CORS (e.g. `http://localhost:5173`)
- `MONGODB_URI` — MongoDB connection string (local or Atlas)
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — Strong random secrets for JWT signing
- `COOKIE_SECURE` / `COOKIE_SAME_SITE` — Cookie flags for HTTP-only session cookies

> Never commit `.env` or hardcode secrets in source files.

## MongoDB Configuration

- **Local MongoDB**: `mongodb://127.0.0.1:27017/shiftmatch`
- **MongoDB Atlas**: `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/shiftmatch?retryWrites=true&w=majority`

The connection module (`src/config/db.js`) validates `MONGODB_URI`, handles connection errors and disconnections, and logs connection host/database names without exposing credentials.

## Running the Server

### Development (with Nodemon)

```bash
npm run dev
```

### Production

```bash
npm start
```

## Initial APIs (Stage 1)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns API status, server status, environment, uptime, and timestamp |
| `GET` | `/api/health/db` | Returns live MongoDB connection status (`200` when connected, `503` otherwise) |

## Response Format

Success:
```json
{
  "success": true,
  "message": "API is healthy",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "Route not found: GET /api/unknown",
  "errors": []
}
```
