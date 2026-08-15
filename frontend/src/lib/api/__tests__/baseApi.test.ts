import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { configureStore } from "@reduxjs/toolkit";
import { baseApi } from "../baseApi";
import { conversationsApi } from "@/features/conversations/api/conversations.api";
import { authApi } from "@/features/auth/api/auth.api";
import authReducer from "@/features/auth/store/authSlice";
import { mockConversation } from "@/__tests__/mocks/data";
import { getAccessToken, setAccessToken } from "@/lib/auth/token-manager";
import { disconnectSocket } from "@/lib/socket/socket-client";

vi.mock("@/lib/auth/token-manager", () => ({
  getAccessToken: vi.fn(),
  setAccessToken: vi.fn(),
  onAccessTokenChange: vi.fn(),
}));

vi.mock("@/lib/socket/socket-client", () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  getSocket: vi.fn(),
}));

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function createStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  });
}

describe("baseApi", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    vi.mocked(setAccessToken).mockImplementation((token) => {
      vi.mocked(getAccessToken).mockReturnValue(token);
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("attaches the access token when present", async () => {
    const store = createStore();
    vi.mocked(getAccessToken).mockReturnValue("access-token");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: { conversations: [mockConversation()] } }),
      ),
    );

    await store.dispatch(conversationsApi.endpoints.getConversations.initiate()).unwrap();

    const request = vi.mocked(fetch).mock.calls[0][0] as Request;
    expect(request.headers.get("Authorization")).toBe("Bearer access-token");
  });

  it("does not set an Authorization header when no token is set", async () => {
    const store = createStore();
    vi.mocked(getAccessToken).mockReturnValue(null);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: { conversations: [mockConversation()] } }),
      ),
    );

    await store.dispatch(conversationsApi.endpoints.getConversations.initiate()).unwrap();

    const request = vi.mocked(fetch).mock.calls[0][0] as Request;
    expect(request.headers.get("Authorization")).toBeNull();
  });

  it("silently refreshes and retries on a 401 for a non-auth endpoint", async () => {
    const store = createStore();
    const conversation = mockConversation();
    vi.mocked(getAccessToken).mockReturnValue("old-token");

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse({ success: false, message: "Unauthorized" }, 401))
        .mockResolvedValueOnce(
          jsonResponse({ success: true, data: { accessToken: "new-token" } }),
        )
        .mockResolvedValueOnce(
          jsonResponse({ success: true, data: { conversations: [conversation] } }),
        ),
    );

    const data = await store
      .dispatch(conversationsApi.endpoints.getConversations.initiate())
      .unwrap();

    expect(setAccessToken).toHaveBeenCalledWith("new-token");
    expect(data).toEqual([conversation]);
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(3);

    const retryRequest = vi.mocked(fetch).mock.calls[2][0] as Request;
    expect(retryRequest.headers.get("Authorization")).toBe("Bearer new-token");
  });

  it("does not refresh on a 401 for an auth endpoint", async () => {
    const store = createStore();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce(
        jsonResponse({ success: false, message: "Unauthorized" }, 401),
      ),
    );

    await expect(
      store.dispatch(authApi.endpoints.refresh.initiate()).unwrap(),
    ).rejects.toBeTruthy();

    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
  });

  it("clears the session when the refresh request fails", async () => {
    const store = createStore();
    vi.mocked(getAccessToken).mockReturnValue("old-token");

    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(jsonResponse({ success: false, message: "Unauthorized" }, 401))
        .mockResolvedValueOnce(
          jsonResponse({ success: false, message: "Invalid session" }, 401),
        ),
    );

    const result = await store.dispatch(conversationsApi.endpoints.getConversations.initiate());

    expect(setAccessToken).toHaveBeenCalledWith(null);
    expect(disconnectSocket).toHaveBeenCalled();
    expect(result.error).toBeDefined();
  });
});
