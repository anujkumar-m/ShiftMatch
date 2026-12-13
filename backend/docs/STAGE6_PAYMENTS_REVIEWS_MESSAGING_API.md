# ShiftMatch Stage 6 APIs: Payments, Reviews, Messaging & Notifications

## Part A – Payment Records (`/api/engagements/:engagementId/payments` & `/api/payments`)

ShiftMatch records payment tracking details only; it does not process transfers or hold funds in escrow.

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/engagements/:engagementId/payments` | Employer owner | Create a payment record (`pending`, `paid`, `partially_paid`, `failed`, `cancelled`). |
| `GET` | `/api/workers/me/payments` | Worker | List worker's payment records. |
| `GET` | `/api/employers/me/payments` | Employer | List employer's payment records. |
| `GET` | `/api/payments/:paymentId` | Engagement participant or Admin | Get payment record details and `statusHistory`. |
| `PATCH` | `/api/payments/:paymentId/status` | Employer owner | Update payment status and append to `statusHistory`. |

---

## Part B – Reviews (`/api/engagements/:engagementId/reviews` & `/api/users/:userId/reviews`)

- Only participants of a `completed` engagement can review each other (1–5 rating, max 1 review per reviewer per engagement).

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/engagements/:engagementId/reviews` | Engagement Worker or Employer | Submit review after engagement is `completed`. |
| `GET` | `/api/users/:userId/reviews` | Public | Published reviews and average rating for a user. |
| `GET` | `/api/workers/me/reviews` | Worker | Reviews received by the authenticated worker. |
| `GET` | `/api/employers/me/reviews` | Employer | Reviews received by the authenticated employer. |

---

## Part C – Real-Time Messaging (REST + Socket.IO)

### REST Endpoints (`/api/conversations`)

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/conversations` | Authenticated active user | Get or create a conversation with `recipientId`. |
| `GET` | `/api/conversations` | Authenticated active user | List user's conversations sorted by `lastActivity`. |
| `GET` | `/api/conversations/:conversationId` | Participant | Get conversation details. |
| `GET` | `/api/conversations/:conversationId/messages` | Participant | Paginated messages in the conversation. |
| `PATCH` | `/api/conversations/:conversationId/read` | Participant | Mark all messages in conversation as read. |

### Socket.IO Events

Socket connections authenticate via HTTP-only `accessToken` cookie, `handshake.auth.token`, or `Authorization: Bearer <token>`. Sender identity is always derived from `socket.user._id`.

| Event | Direction | Payload | Notes |
| --- | --- | --- | --- |
| `connection` | Server | — | Joins `user:<userId>` room for real-time notifications. |
| `join_conversation` | Client → Server | `{ conversationId }` | Verifies membership before joining `conversation:<id>`. |
| `send_message` | Client → Server | `{ conversationId, content, messageType }` | Persists message and broadcasts `receive_message`. |
| `receive_message` | Server → Room | Message object | Emitted to `conversation:<id>`. |
| `message_read` | Bidirectional | `{ conversationId }` | Marks messages read and notifies room. |
| `typing` / `stop_typing` | Bidirectional | `{ conversationId }` | Broadcasts typing indicator to other participants. |
| `notification:new` | Server → User | Notification object | Emitted to `user:<userId>` whenever a notification is created. |

---

## Part D & E – Notifications (`/api/notifications`)

All endpoints enforce notification ownership. Deduplication (`dedupeKey`) prevents duplicate notifications on retried requests.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/notifications` | List notifications + `unreadCount` (supports `?unreadOnly=true`). |
| `PATCH` | `/api/notifications/:notificationId/read` | Mark single notification as read. |
| `PATCH` | `/api/notifications/read-all` | Mark all notifications as read. |
| `DELETE` | `/api/notifications/:notificationId` | Delete a notification. |
