# NexTalk — Socket.IO Server Conventions

Rules an AI (or a teammate) should follow when writing or extending Socket.IO
code in the NexTalk backend. Pairs with `api.md`.

---

## 1. Event naming

- Format: `resource:action`, lowercase, colon-separated. Matches existing
  `conversation:join`, `typing:start`, `typing:stop`.
- Server→client events that mirror a REST create/update should use the same
  resource noun as the REST route: `POST /conversations/:id/messages` →
  emit `message:new`. This keeps the mental model of "REST persists, socket
  broadcasts" consistent and searchable.
- Reserve `error` for the built-in Socket.IO error channel. Don't invent a
  parallel `error:*` namespace unless you need typed error categories.

## 2. Connection & authentication

- Auth token arrives via `socket.handshake.auth.token` (already the
  convention) — verify it in a connection middleware
  (`io.use((socket, next) => ...)`), not inside individual event handlers.
  Attach the decoded user (`socket.data.user`) once, here.
- Reject unauthenticated sockets at `connection` time with
  `next(new Error("..."))` rather than letting them connect and fail later —
  cheaper and avoids half-authenticated state.
- Never trust `conversationId`/`userId` values coming from the client without
  re-checking against the DB — the JWT tells you *who*, not what they're
  allowed to touch.

## 3. Rooms

- One Socket.IO room per conversation, named by the conversation's Mongo
  `_id` (string). Don't invent a separate room-id scheme — keeps
  socket-side and REST-side references identical for debugging.
- **`conversation:join` must verify participancy** before calling
  `socket.join(conversationId)`: look up the conversation, confirm
  `socket.data.user.id` is in its participant list. Reject via ack error
  otherwise (see §5). This is currently undocumented and is a real
  authorization gap if skipped.
- Provide a matching `leave:conversation` event (not in the current doc) so
  clients can leave a room when navigating away, rather than accumulating
  room memberships for the life of the socket connection.
- On `disconnect`, Socket.IO auto-leaves all rooms — you don't need to
  manually clean these up, but you do need to clean up any *application*
  state tied to the room (see §4, typing).

## 4. Typing indicators

- `typing:start` broadcasts to the room *excluding the sender*
  (`socket.to(conversationId).emit(...)`), not `io.to(...)`, so users don't
  see their own typing echoed back.
- Every `typing:start` must have a corresponding expiry, independent of
  whether the client sends `typing:stop`:
  - Client-side: restart a short timeout (~3–5s) on each keystroke that
    auto-emits `typing:stop`.
  - Server-side (defense in depth): if a socket disconnects while marked
    "typing" in any room, emit `typing:stop` on its behalf on `disconnect`.
    Otherwise a dropped connection leaves other participants seeing a
    permanently stuck indicator.

## 5. Acknowledgements & errors

- Every client→server event that the client needs to react to
  (`conversation:join`, and any future `leave:conversation`,
  `message:send`-style events) must support an ack callback, not just a
  broadcast side effect. Current shape (`{ success: true, conversationId }`) is
  fine — extend it uniformly:
  ```ts
  // success
  { success: true, ...data }
  // failure
  { success: false, code: "NOT_A_PARTICIPANT" | "CONVERSATION_NOT_FOUND" | "INVALID_PAYLOAD", message: string }
  ```
- Don't throw inside a socket handler and let it become an unhandled
  rejection — always `try/catch` and resolve the ack with an error shape,
  or emit `socket.emit("error", { code, message })` if there's no ack
  (e.g. a malformed event with no callback provided).
- Validate every incoming payload with the same Zod schemas used for REST
  where the shape overlaps (e.g. `conversationId` format) — don't
  duplicate validation logic by hand in socket handlers.

## 6. Message delivery pattern (persist via REST, broadcast via socket)

Since messages are created through `POST /api/v1/conversations/:id/messages`
and not a socket event, the write path and the fan-out path are separate —
keep them explicitly connected:

1. REST handler validates, persists the message via Mongoose.
2. After a successful save, the **same handler** (not a client-triggered
   socket event) does `io.to(conversationId).emit("message:new", message)`.
3. This means your Express route handler needs access to the `io` instance
   (attach it to `app.locals.io` or inject via a small service module) —
   decide this once, don't wire it ad hoc per route.
4. Apply the same pattern to read receipts: after
   `PATCH /conversations/:id/messages/:messageId/read` succeeds, emit
   `message:read` to the room so other clients update read state live.

## 7. Presence (online/away/offline)

`User.status.state` already exists in the schema, so decide this
deliberately rather than letting it drift:

- On `connection`: set user status to `online`, broadcast `user:status` to
  rooms the user shares with others (or to their friends list).
- On `disconnect`: don't immediately flip to `offline` — debounce a few
  seconds (users refreshing a page disconnect/reconnect rapidly). A simple
  `setTimeout` cleared on reconnect avoids status flicker.
- Keep this logic in one place (a presence service), not scattered across
  handlers, since both `connection` and `disconnect` need to touch it.

## 8. General

- Keep socket event handlers thin: validate → authorize → delegate to the
  same service/controller functions the REST layer uses. Avoid duplicating
  business logic between `messageController.js` and a socket handler.
- Log connect/disconnect/join/leave with the user id and conversation id at
  debug level — this is usually the fastest way to diagnose "why didn't
  this user get the broadcast" bugs.