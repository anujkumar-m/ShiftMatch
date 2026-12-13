# ShiftMatch Frontend Integration Guide

## 1. Axios Configuration & Cookie Authentication

In `frontend/src/services/api.js`:
```js
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  timeout: 12000,
})
```
- Set `VITE_API_BASE_URL=http://localhost:5000` in `frontend/.env` to connect to the backend.
- The backend sets HTTP-only `accessToken` and `refreshToken` cookies and a readable `csrfToken` cookie.

## 2. Automatic Refresh & Error Handling

- When any request returns `401`, the response interceptor calls `POST /api/auth/refresh` once and retries the original request.
- If refresh fails, it dispatches `shiftmatch:session-expired` so `AuthContext` clears the user state.
- All backend responses follow `{ success, message, data }` or `{ success, message, errors }`.

## 3. Role-Based API Usage & Pagination

- Check `user.roles` (`['worker']`, `['employer']`, `['worker', 'employer']`, `['admin']`) and `user.activeRole`.
- Switch roles via `PATCH /api/auth/active-role` with `{ activeRole }`.
- Paginated endpoints return `data.pagination`: `{ total, page, limit, totalPages, hasNextPage, hasPrevPage }`.

## 4. File Uploads

Use `FormData` with `withCredentials: true`:
```js
const form = new FormData()
form.append('title', 'ID Proof')
form.append('documentType', 'identity_proof')
form.append('file', fileObject)
await api.post('/api/workers/me/documents', form)
```

## 5. Socket.IO Integration

```js
import { io } from 'socket.io-client'

const socket = io(import.meta.env.VITE_API_BASE_URL, {
  withCredentials: true,
})

socket.emit('join_conversation', { conversationId }, ack => {})
socket.emit('send_message', { conversationId, content: 'Hello!' }, ack => {})
socket.on('receive_message', message => {})
socket.on('notification:new', notification => {})
```
