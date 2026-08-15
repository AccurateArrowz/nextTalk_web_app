import { describe, it, expect, vi, beforeEach } from "vitest";

const io = vi.hoisted(() => vi.fn());

vi.mock("socket.io-client", () => ({
  io,
}));

describe("socket-client", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  function createSocket(connected = false) {
    const socket = {
      auth: {} as { token?: string | null },
      connected,
      on: vi.fn(),
      off: vi.fn(),
      emit: vi.fn(),
      disconnect: vi.fn().mockReturnThis(),
      connect: vi.fn(),
    };
    return socket;
  }

  async function loadModules() {
    const { setAccessToken, getAccessToken } = await import("@/lib/auth/token-manager");
    const socketClient = await import("@/lib/socket/socket-client");
    return { setAccessToken, getAccessToken, socketClient };
  }

  it("creates a new socket connection with the current token", async () => {
    const socket = createSocket();
    io.mockReturnValue(socket);

    const { setAccessToken, socketClient } = await loadModules();
    setAccessToken("access-token");

    const result = socketClient.connectSocket();

    expect(io).toHaveBeenCalledWith("http://localhost:8000", {
      auth: { token: "access-token" },
      withCredentials: true,
      autoConnect: true,
    });
    expect(result).toBe(socket);
  });

  it("reuses an existing socket and reconnects if needed", async () => {
    const socket = createSocket(false);
    io.mockReturnValue(socket);

    const { setAccessToken, socketClient } = await loadModules();
    setAccessToken("token-1");

    socketClient.connectSocket();
    setAccessToken("token-2");
    const result = socketClient.connectSocket();

    expect(result).toBe(socket);
    expect(socket.auth).toEqual({ token: "token-2" });
    expect(socket.connect).toHaveBeenCalled();
  });

  it("returns the existing socket via getSocket", async () => {
    const socket = createSocket(true);
    io.mockReturnValue(socket);

    const { setAccessToken, socketClient } = await loadModules();
    setAccessToken("token");
    socketClient.connectSocket();

    expect(socketClient.getSocket()).toBe(socket);
  });

  it("disconnects and clears the socket", async () => {
    const socket = createSocket(true);
    io.mockReturnValue(socket);

    const { setAccessToken, socketClient } = await loadModules();
    setAccessToken("token");
    socketClient.connectSocket();

    socketClient.disconnectSocket();

    expect(socket.disconnect).toHaveBeenCalled();
    expect(socketClient.getSocket()).toBeNull();
  });

  it("disconnects the socket when the access token is cleared", async () => {
    const socket = createSocket(true);
    io.mockReturnValue(socket);

    const { setAccessToken, socketClient } = await loadModules();
    setAccessToken("token");
    socketClient.connectSocket();

    setAccessToken(null);

    expect(socket.disconnect).toHaveBeenCalled();
    expect(socketClient.getSocket()).toBeNull();
  });

  it("updates auth and reconnects an already connected socket on token change", async () => {
    const socket = createSocket(true);
    io.mockReturnValue(socket);

    const { setAccessToken, socketClient } = await loadModules();
    setAccessToken("token");
    socketClient.connectSocket();

    setAccessToken("new-token");

    expect(socket.auth).toEqual({ token: "new-token" });
    expect(socket.disconnect).toHaveBeenCalled();
    expect(socket.connect).toHaveBeenCalled();
  });

  it("updates auth without forcing reconnect when the socket is still connecting", async () => {
    const socket = createSocket(false);
    io.mockReturnValue(socket);

    const { setAccessToken, socketClient } = await loadModules();
    setAccessToken("token");
    socketClient.connectSocket();

    setAccessToken("new-token");

    expect(socket.auth).toEqual({ token: "new-token" });
    expect(socket.disconnect).not.toHaveBeenCalled();
    expect(socket.connect).not.toHaveBeenCalled();
  });
});
