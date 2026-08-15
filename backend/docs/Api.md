# Backend API Reference

This document describes the current backend HTTP and Socket.IO surface for the NextTalk app.

## Base URL

- HTTP API base: `http://<host>:<port>/api/v1`
- Health check: `http://<host>:<port>/health`
- Socket.IO server: `http://<host>:<port>`

> For local device testing, bind the server to `0.0.0.0` and use your Mac’s LAN IP address from the same network.

## Authentication

Most protected endpoints require an access token in the `Authorization` header:

```http
Authorization: Bearer <accessToken>
```

The auth flow also sets a refresh token as an `HttpOnly` cookie named `refreshToken`.

### Common response shape

All API responses from the nextTalk API conform to a standard JSON envelope format, with a consistent structure for success, paginated, validation error, and other error scenarios.

> Date/time fields are represented as ISO 8601 strings.

## Summary Table

| Scenario | Status | `success` | Key fields |
|---|---|---|---|
| Success (general) | 200 / 201 | `true` | `data`, `message?` |
| Success (paginated) | 200 | `true` | `data[]`, `pagination` |
| Validation error | 400 | `false` | `message`, `errors[]` |
| Bad request | 400 | `false` | `message` |
| Unauthorized | 401 | `false` | `message` |
| Auth middleware error | 401 / 403 / 500 | `false` | `message` |
| Forbidden | 403 | `false` | `message` |
| Not found | 404 | `false` | `message` |
| Conflict | 409 | `false` | `message` |
| Internal server error | 500 | `false` | `message` |
| Unhandled global error | 500 | `false` | `message` |

---

## Response Shapes

### 1. Success (General)
Returned for non-paginated successful operations (e.g., entity creation, updates, single resource retrieval).
```json
{
  "success": true,
  "data": {
    "id": "user_123",
    "username": "johndoe",
    "email": "john@example.com"
  },
  "message": "User updated successfully"
}
```

### 2. Success (Paginated)
Returned when retrieving lists of resources with pagination.
```json
{
  "success": true,
  "data": [
    {
      "id": "msg_1",
      "content": "Hello"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

### 3. Validation Error
Returned when request parameters, query string, or body fail Zod validation schema checks.
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email address"
    },
    {
      "field": "password",
      "message": "Password must be at least 8 characters long"
    }
  ]
}
```

### 4. Generic/Standard Error
Returned for other errors (e.g. Unauthorized, Not Found, Forbidden, Internal Server Errors).
```json
{
  "success": false,
  "message": "Unauthorized access"
}
```


## HTTP Endpoints

### 1. Auth

| Method | Path | Auth | Description |
|---|---|---:|---|
| `POST` | `/api/v1/auth/register` | No | Register a new user. |
| `POST` | `/api/v1/auth/login` | No | Log in and receive an access token. |
| `POST` | `/api/v1/auth/refresh` | No | Refresh an access token using the refresh cookie. |
| `POST` | `/api/v1/auth/logout` | No | Clear the refresh token cookie. |

#### Register payload

```json
{
  "username": "string",
  "email": "user@example.com",
  "password": "min-8-chars",
  "firstName": "optional",
  "lastName": "optional"
}
```

#### Login payload

```json
{
  "email": "user@example.com",
  "password": "string"
}
```

#### Register / Login success response

```json
{
  "message": "string",
  "user": {
    "id": "string",
    "username": "string",
    "email": "string",
    "role": "user | platformAdmin",
    "firstName": "string | null",
    "lastName": "string | null",
    "avatarUrl": "string | null",
    "status": {
      "state": "online | offline | away",
      "lastSeenAt": "string"
    }
  },
  "accessToken": "string"
}
```

#### Refresh response

```json
{
  "message": "string",
  "accessToken": "string"
}
```

#### Session Restoration Flow

On app boot, the client performs a silent session restoration:

1. **POST /api/v1/auth/refresh** — Exchanges the httpOnly `refreshToken` cookie for a fresh access token
2. **GET /api/v1/users/me** — Fetches the authenticated user's profile to restore UI state

This allows the user to remain logged in after a hard page reload. Both requests are made automatically by the client; no user interaction is required.

### 2. Users

| Method | Path | Auth | Description |
|---|---|---:|---|
| `GET` | `/api/v1/users/me` | Yes | Get auth user profile. |
| `PATCH` | `/api/v1/users/me` | Yes | Update profile. Supports multipart `profileImage` upload. |
| `PATCH` | `/api/v1/users/me/password` | Yes | Change password. |
| `PATCH` | `/api/v1/users/me/focus-mode` | Yes | Toggle focus mode. |
| `GET` | `/api/v1/users/search` | Yes | Search users by username. |

#### Update profile payload

```json
{
  "firstName": "string | null",
  "lastName": "string | null",
  "email": "user@example.com"
}
```

Multipart upload form:

```text
profileImage=<image file>
```

#### Change password payload

```json
{
  "currentPassword": "string",
  "newPassword": "min-8-chars"
}
```

#### Focus mode payload

```json
{
  "enabled": true
}
```

### 3. Friends

| Method | Path | Auth | Description |
|---|---|---:|---|
| `POST` | `/api/v1/friends/request` | Yes | Send a friend request. |
| `PATCH` | `/api/v1/friends/request/:id` | Yes | Accept or decline a friend request. |
| `GET` | `/api/v1/friends` | Yes | List accepted friends. |
| `GET` | `/api/v1/friends/requests/incoming` | Yes | List incoming pending requests. |
| `GET` | `/api/v1/friends/requests/outgoing` | Yes | List outgoing pending requests. |
| `DELETE` | `/api/v1/friends/:friendId` | Yes | Remove a friend. |
| `POST` | `/api/v1/friends/block` | Yes | Block a user. |

#### Send request payload

```json
{
  "recipientId": "string"
}
```

#### Respond to request payload

```json
{
  "action": "accept | decline"
}
```

#### Block payload

```json
{
  "targetId": "string"
}
```

### 4. Conversations

All conversation routes require authentication.

| Method | Path | Auth | Description |
|---|---|---:|---|
| `POST` | `/api/v1/conversations` | Yes | Create a friend-gated direct chat or a group conversation. |
| `GET` | `/api/v1/conversations` | Yes | List conversations for the current user. |
| `GET` | `/api/v1/conversations/:id` | Yes | Get one conversation by id. |
| `POST` | `/api/v1/conversations/:id/participants` | Yes | Invite a participant. |
| `DELETE` | `/api/v1/conversations/:id/participants/:userId` | Yes | Remove a participant. |
| `PATCH` | `/api/v1/conversations/:id/settings` | Yes | Toggle history visibility for new members. |
| `GET` | `/api/v1/conversations/:id/messages` | Yes | Fetch paginated message history. |
| `POST` | `/api/v1/conversations/:id/messages` | Yes | Send a new message. |
| `PATCH` | `/api/v1/conversations/:id/messages/:messageId/read` | Yes | Mark a message as read. |
| `DELETE` | `/api/v1/conversations/:id/messages/:messageId?scope=me\|everyone` | Yes | Soft delete a message (for me or everyone). |
| `POST` | `/api/v1/conversations/:id/messages/:messageId/reactions` | Yes | Add or change a reaction. |
| `DELETE` | `/api/v1/conversations/:id/messages/:messageId/reactions` | Yes | Remove the current user's reaction. |

#### Create conversation payload

Direct conversation:

```json
{
  "type": "direct",
  "targetUserId": "string"
}
```

The target user must already have an accepted friendship with the current user. Existing direct conversations also require the friendship to still be accepted before new messages can be sent.

Group conversation:

```json
{
  "type": "group",
  "name": "string",
  "participantIds": ["string", "string"]
}
```

The creator is added automatically as the group admin. `participantIds` are added as members, and every listed user must exist.

#### Invite participant payload

```json
{
  "userId": "string"
}
```

Only group admins can invite or remove participants. New invited participants get `visibleFrom` set to their join time by default, so message history before that time is hidden from them.

#### Update conversation settings payload

```json
{
  "allowHistoryForNewMembers": true
}
```

Only group admins can update this setting. When enabled, new members can see previous messages; when disabled, future members only see messages from their join point. Enabling the setting also unlocks history for existing restricted members.

#### Message history query params

```text
before=<message-id>
limit=<number>
```

#### Send message payload

**Text message:**
```json
{
  "type": "text",
  "content": "Hello, how are you?"
}
```

**Media message (image, video, audio, file):**
```json
{
  "type": "image",
  "content": "Check out this photo!",
  "media": {
    "url": "https://example.com/image.jpg",
    "mimeType": "image/jpeg",
    "sizeBytes": 1024000,
    "width": 1920,
    "height": 1080,
    "altText": "Sunset over the ocean"
  }
}
```

**Media message with minimal fields:**
```json
{
  "type": "video",
  "media": {
    "url": "https://example.com/video.mp4",
    "mimeType": "video/mp4",
    "sizeBytes": 52428800,
    "durationSeconds": 120,
    "thumbnailUrl": "https://example.com/thumbnail.jpg"
  }
}
```

**Send message response:**
```json
{
  "success": true,
  "data": {
    "message": {
      "id": "msg_123",
      "conversationId": "conv_456",
      "senderId": "user_789",
      "type": "image",
      "content": "Check out this photo!",
      "media": {
        "url": "https://example.com/image.jpg",
        "mimeType": "image/jpeg",
        "sizeBytes": 1024000,
        "width": 1920,
        "height": 1080,
        "altText": "Sunset over the ocean"
      },
      "readBy": [
        {
          "userId": "user_789",
          "readAt": "2026-07-26T10:30:00.000Z"
        }
      ],
      "reactions": [],
      "deletedAt": null,
      "createdAt": "2026-07-26T10:30:00.000Z",
      "updatedAt": "2026-07-26T10:30:00.000Z"
    }
  },
  "message": "Message sent"
}
```

**Message types and requirements:**
- `text`: Requires `content` field. `media` is ignored.
- `image` / `video` / `audio` / `file`: Requires `media.url`. `content` is optional (for captions/descriptions).

#### Soft delete a message

```text
DELETE /api/v1/conversations/:id/messages/:messageId?scope=me
DELETE /api/v1/conversations/:id/messages/:messageId?scope=everyone
```

- `me` — the message is hidden for the current user only. It remains visible to everyone else.
- `everyone` — the message is hidden for all participants. Only the original sender or a group admin can use this scope.

**Response:**

```json
{
  "success": true,
  "data": null,
  "message": "Message deleted for you"
}
```

#### Add a reaction

```text
POST /api/v1/conversations/:id/messages/:messageId/reactions
```

**Payload:**

```json
{
  "emoji": "👍"
}
```

Allowed emojis: `👍`, `❤️`, `😂`, `😮`, `😢`, `🎉`

A user can only have one reaction per message. Sending a different emoji replaces the existing one.

**Response:**

```json
{
  "success": true,
  "data": {
    "message": { ... }
  },
  "message": "Reaction added"
}
```

#### Remove a reaction

```text
DELETE /api/v1/conversations/:id/messages/:messageId/reactions
```

**Response:**

```json
{
  "success": true,
  "data": {
    "message": { ... }
  },
  "message": "Reaction removed"
}
```

### 5. Media

| Method | Path | Auth | Description |
|---|---|---:|---|
| `POST` | `/api/v1/media/upload-url` | Yes | Get a short-lived signed URL to upload a file directly to storage. |
| `GET` | `/api/v1/conversations/:id/messages/:messageId/media-url` | Yes | Get a short-lived signed URL to view/download a message's attachment. |

The client uploads the file directly to `uploadUrl` (not to the backend). The backend never sees the file bytes — it only issues a signed URL scoped to one object key.

#### Request payload

```json
{
  "category": "avatar | chat-attachment",
  "contentType": "image/png",
  "fileName": "photo.png",
  "fileSize": 204800
}
```

- `category` selects the destination bucket and the allowed content types / max size:
  - `avatar`: public bucket (profile/group avatars), images only, max 5 MB.
  - `chat-attachment`: private bucket (chat attachments), images/audio/video/pdf/docx, max 25 MB.
- `fileName` is optional and only used to preserve the file extension in the generated object key.
- `fileSize` is optional; when provided it is validated against the category's max size.

#### Response

```json
{
  "success": true,
  "data": {
    "uploadUrl": "https://storage.googleapis.com/...",
    "method": "PUT",
    "objectKey": "chat-attachment/user_789/6d1f...-photo.png",
    "expiresAt": "2026-07-27T10:15:00.000Z"
  },
  "message": "Upload URL created"
}
```

- Upload the file with `PUT`, setting the `Content-Type` header to the same `contentType` sent in the request.
- Save `objectKey` (or a URL derived from it) on the client side to reference the file afterwards — e.g. as `media.url` when sending a message, or as the profile `avatarUrl`.
- The backend is not coupled to any specific cloud provider at the code level (see `StorageProvider` interface); Google Cloud Storage is the current implementation.

#### Read / view an existing attachment

Use the conversation message endpoint to fetch a short-lived signed GET URL for an already-uploaded attachment. Only conversation participants can view the media in a private `chat-attachment` bucket.

**Response**

```json
{
  "success": true,
  "data": {
    "readUrl": "https://storage.googleapis.com/...",
    "expiresAt": "2026-07-27T10:20:00.000Z"
  },
  "message": "Media URL created"
}
```

### 6. AI

Powered by [OpenRouter](https://openrouter.ai) via the Vercel AI SDK. Configure `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` (see `.env.example`) to enable these routes.

| Method | Path | Auth | Description |
|---|---|---:|---|
| `POST` | `/api/v1/ai/conversations/:id/summarize` | Yes | Streams a summary of a conversation's most recent messages. |
| `POST` | `/api/v1/ai/ask` | Yes | Streams an answer to a free-form question, optionally grounded in a conversation's recent messages. |

Both routes:
- Require the caller to be a participant of `conversationId` (when provided) — same access rules as fetching messages.
- Only ever send the **last N messages** (`count`, default/cap from `AI_MAX_CONTEXT_MESSAGES`, hard max 100) of a conversation to the AI provider — never the full history.
- Are rate-limited per user (10 requests/minute) to bound provider cost/abuse.
- Respond with a **streamed `text/plain` body** (chunked transfer), not a JSON envelope — read the response as a stream on the client.

#### POST /ai/conversations/:id/summarize

```json
{
  "count": 30
}
```
`count` is optional (defaults to `AI_MAX_CONTEXT_MESSAGES`, max 100).

#### POST /ai/ask

```json
{
  "prompt": "What did we decide about the launch date?",
  "conversationId": "conv_456",
  "count": 30
}
```
- `prompt` is required (1-4000 chars).
- `conversationId` is optional — when provided, the conversation's recent messages are included as context; when omitted, the question is answered standalone.
- `count` is optional, same semantics as above.

### 7. Admin Users

| Method | Path | Auth | Description |
|---|---|---:|---|
| `GET` | `/api/v1/admin/users` | Yes, platformAdmin | List users. |
| `GET` | `/api/v1/admin/users/:id` | Yes, platformAdmin | Get one user. |
| `POST` | `/api/v1/admin/users` | Yes, platformAdmin | Create a user. |
| `PUT` | `/api/v1/admin/users/:id` | Yes, platformAdmin | Replace user record. |
| `PATCH` | `/api/v1/admin/users/:id` | Yes, platformAdmin | Update user record. |
| `DELETE` | `/api/v1/admin/users/:id` | Yes, platformAdmin | Delete a user. |

### 8. Health

| Method | Path | Auth | Description |
|---|---|---:|---|
| `GET` | `/health` | No | Simple uptime/health check. |

#### Health response

```json
{
  "status": "success",
  "service": "nexttalk-backend",
  "uptime": 123.456,
  "timestamp": "2026-07-25T12:34:56.789Z"
}
```

## Socket.IO Events

The backend initializes Socket.IO on the same HTTP server used for REST endpoints.

### Connection

- Endpoint: `http://<host>:<port>`
- Client transport: Socket.IO
- Authentication: JWT access token must be supplied through `socket.handshake.auth.token`
- Room naming: conversation rooms use `conversation:<conversationId>`
- Authorization: the server always re-checks conversation membership before allowing room join or room-targeted behavior

### Events

| Event | Direction | Description |
|---|---|---|
| `conversation:join` | Client → Server | Join a conversation room. |
| `typing:start` | Client → Server | Broadcast typing indicator to conversation participants. |
| `typing:stop` | Client → Server | Stop typing broadcast. |
| `message:new` | Server → Client | New message fan-out for joined conversation members. |
| `message:read` | Server → Client | Read receipt fan-out for joined conversation members. |
| `message:deleted` | Server → Client | A message was soft-deleted. |
| `message:reaction` | Server → Client | A reaction was added or removed. |

#### `conversation:join`

Payload:

```ts
conversationId: string
```

Acknowledgement shape:

```json
{
  "success": true,
  "conversationId": "string"
}
```

Failure acknowledgement:

```json
{
  "success": false,
  "message": "Conversation not found"
}
```

#### `typing:start` / `typing:stop`

Payload:

```json
{
  "conversationId": "string"
}
```

Acknowledgement shape:

```json
{
  "success": true
}
```

Server broadcast payload:

```json
{
  "conversationId": "string",
  "userId": "string"
}
```

#### `message:deleted`

Broadcast when a message is soft-deleted.

```json
{
  "messageId": "string",
  "userId": "string",
  "scope": "me" | "everyone"
}
```

- When `scope` is `"me"`, only the `userId` that deleted it should hide the message locally.
- When `scope` is `"everyone"`, all clients should remove the message.

#### `message:reaction`

Broadcast when a reaction is added or removed.

```json
{
  "messageId": "string",
  "userId": "string",
  "emoji": "string",
  "action": "added" | "removed"
}
```

## Socket usage notes for Flutter and React

- Connect with the current access token in the handshake auth payload.
- Join the active conversation room after the REST conversation load succeeds.
- Listen for `message:new`, `message:read`, `message:deleted`, `message:reaction`, `typing:start`, and `typing:stop` while the conversation screen is visible.
- Unsubscribe or disconnect cleanly when the user leaves the screen or signs out.
- Reconnect with a fresh access token after refresh or login/logout changes.
- Do not assume an open socket connection still means the user is authorized. If access changes, refetch or reconnect.

## Notes for Flutter / iOS

- Use the backend LAN IP on the same Wi‑Fi network.
- Keep the app’s CORS origin configured in the environment for the device origin you use during development.
- For realtime chat, connect the Socket.IO client to the same host/port as the REST API.
- If you are using an emulator or device simulator, the reachable host may differ from your local machine host.
