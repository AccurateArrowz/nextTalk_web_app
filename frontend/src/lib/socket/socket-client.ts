import { io, type Socket } from "socket.io-client";
import { getAccessToken, onAccessTokenChange } from "@/lib/auth/token-manager";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:8000";

let socket: Socket | null = null;

/**
 * Connect (or reuse) the socket for the current session. Call once after
 * a successful login / silent refresh. Safe to call multiple times —
 * it's a no-op if already connected with a live token.
 */
export function connectSocket(): Socket {
  const token = getAccessToken();

  if (socket) {
    // Reuse the existing instance instead of spinning up a second one
    // while the first is still mid-handshake (creating a new `io()` here
    // would orphan the in-flight connection rather than replace it).
    socket.auth = { token };
    if (!socket.connected) socket.connect();
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    withCredentials: true,
    autoConnect: true,
  });

  return socket;
}

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}

export function getSocket(): Socket | null {
  return socket;
}

/**
 * Keep the socket's auth token fresh: if the access token changes
 * (silent refresh, or cleared on logout), reconnect so the server sees
 * the new token rather than continuing on a stale one.
 */
onAccessTokenChange((token) => {
  if (!socket) return;
  if (token === null) {
    disconnectSocket();
    return;
  }
  socket.auth = { token };

  // Only force a reconnect if the socket is already fully connected.
  // If it's still mid-handshake, disconnecting now would close the
  // WebSocket before it finishes opening (logged by the browser as
  // "WebSocket is closed before the connection is established");
  // the in-flight attempt will pick up the auth value we just set above
  // on its next connection attempt anyway.
  if (socket.connected) {
    socket.disconnect().connect();
  }
});
