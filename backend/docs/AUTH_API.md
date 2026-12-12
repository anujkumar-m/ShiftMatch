# ShiftMatch Authentication & Authorization API (Stage 2)

## Cookie & Session Behavior Expected by the React Frontend

The backend uses **HTTP-only cookies** for browser authentication. The React frontend (`axios` / `fetch`) **must not** store JWTs in `localStorage` and **must** send requests with `withCredentials: true` (already configured in `frontend/src/services/api.js`).

### Cookies Set on Login / Refresh

| Cookie | Flags | Purpose |
| --- | --- | --- |
| `accessToken` | `httpOnly: true`, `sameSite: COOKIE_SAME_SITE`, `secure: COOKIE_SECURE`, `path: '/'` | Short-lived JWT (`JWT_ACCESS_EXPIRES_IN`, default `15m`) authenticating API requests. |
| `refreshToken` | `httpOnly: true`, `sameSite: COOKIE_SAME_SITE`, `secure: COOKIE_SECURE`, `path: '/'` | Rotating refresh JWT (`JWT_REFRESH_EXPIRES_IN`, default `7d`) backed by a hashed `Session` record in MongoDB. |
| `csrfToken` | `httpOnly: false`, `sameSite: COOKIE_SAME_SITE`, `secure: COOKIE_SECURE`, `path: '/'` | Optional double-submit CSRF token; if the frontend sends `X-CSRF-Token`, it must match this cookie. |

### CORS & CSRF Rules
- `CLIENT_URL` must match the React frontend origin (e.g. `http://localhost:5173`).
- Credentialed CORS is enabled only for `CLIENT_URL` (no wildcard `*`).
- State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) with auth cookies validate `Origin` against `CLIENT_URL` and check `X-CSRF-Token` if provided.

### Frontend Session Lifecycle
1. On app load, the frontend calls `GET /api/auth/me` with `withCredentials: true`.
2. If `accessToken` is expired (`401`), the frontend calls `POST /api/auth/refresh` (with `withCredentials: true`) to rotate `refreshToken` and receive a new `accessToken` cookie, then retries `GET /api/auth/me`.
3. Refresh-token reuse detection: if a previously rotated/revoked `refreshToken` is replayed, the entire session family is revoked and the user must log in again.
4. On `POST /api/auth/logout`, the backend revokes the refresh session in MongoDB and clears all auth cookies.

---

## Response Standard

Success:
```json
{
  "success": true,
  "message": "...",
  "data": {}
}
```

Error:
```json
{
  "success": false,
  "message": "...",
  "errors": []
}
```

---

## Authentication Endpoints (`/api/auth`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a `worker`, `employer`, or `both` account. Blocks `admin`. |
| `POST` | `/api/auth/login` | Public | Verify credentials (`email` or `identifier` + `password`), enforce `accountStatus === 'active'`, set auth cookies. |
| `POST` | `/api/auth/logout` | Public/Cookie | Revoke refresh session in DB and clear auth cookies. |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token and issue a fresh access token cookie. |
| `GET` | `/api/auth/me` | `authenticate` + `requireActiveAccount` | Return `{ user }` for the current authenticated session. |
| `POST` | `/api/auth/forgot-password` | Public | Generate hashed reset token (15m TTL) without revealing email existence. |
| `POST` | `/api/auth/reset-password` | Public | Validate reset token, update `passwordHash`, revoke all active sessions. |
| `POST` | `/api/auth/verify-email` | Public | Validate email verification token and mark `emailVerified: true`. |
| `POST` | `/api/auth/resend-verification` | Public | Re-issue verification token for unverified active accounts without enumeration. |
| `PATCH` | `/api/auth/active-role` | `authenticate` + `requireActiveAccount` | Switch `activeRole` among the user's assigned roles (`worker` / `employer`). Blocks `admin` escalation. |

## User Management Endpoints (`/api/users`)

All `/api/users/*` routes require `authenticate` and `requireActiveAccount`.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/users/me` | Return current user's safe profile. |
| `PATCH` | `/api/users/me` | Update only `fullName`, `phone`, `profileImage`. Rejects `roles`, `accountStatus`, `emailVerified`, etc. |
| `PATCH` | `/api/users/me/password` | Verify `currentPassword`, set `newPassword`, revoke active sessions, clear cookies. |
| `PATCH` | `/api/users/me/roles` | Update self-assignable roles (`worker`, `employer`). Strictly blocks `admin`. |
| `DELETE` | `/api/users/me` | Deactivate account (`accountStatus = 'deactivated'`), revoke all sessions, clear cookies. |

## Role-Protected Workspace Entry Endpoints

| Method | Path | Required Role |
| --- | --- | --- |
| `GET` | `/api/workers/me` | `worker` |
| `GET` | `/api/employers/me` | `employer` |
| `GET` | `/api/admin/dashboard` | `admin` |
