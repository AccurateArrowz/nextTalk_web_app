import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { act } from "react";
import React from "react";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import {
  useLoginMutation,
  useRegisterMutation,
  useRefreshMutation,
  useGetMeQuery,
  useUpdateMeMutation,
  useLogoutMutation,
} from "../api/auth.api";
import { baseApi } from "@/lib/api/baseApi";
import authReducer from "../store/authSlice";
import { mockAuthUser } from "@/__tests__/mocks/data";
import { setAccessToken } from "@/lib/auth/token-manager";
import { connectSocket, disconnectSocket } from "@/lib/socket/socket-client";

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

function createStore(preloadedState = {}) {
  return configureStore({
    reducer: {
      auth: authReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
    preloadedState,
  });
}

function createWrapper(store = createStore()) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(
      Provider,
      { store },
      React.createElement(BrowserRouter, {}, children),
    );
  };
}

describe("authApi", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("login stores token, connects socket and sets user", async () => {
    const store = createStore();
    const user = mockAuthUser();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          success: true,
          data: { user, accessToken: "access-token" },
          message: "Login successful",
        }),
      ),
    );

    const { result } = renderHook(() => useLoginMutation(), { wrapper: createWrapper(store) });
    const [login] = result.current;

    await act(async () => {
      await login({ email: "test@example.com", password: "password" }).unwrap();
    });

    expect(setAccessToken).toHaveBeenCalledWith("access-token");
    expect(connectSocket).toHaveBeenCalled();
    expect(store.getState().auth.status).toBe("authenticated");
    expect(store.getState().auth.user).toEqual(user);
  });

  it("register stores token, connects socket and sets user", async () => {
    const store = createStore();
    const user = mockAuthUser();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          success: true,
          data: { user, accessToken: "register-token" },
          message: "Registered",
        }),
      ),
    );

    const { result } = renderHook(() => useRegisterMutation(), { wrapper: createWrapper(store) });
    const [register] = result.current;

    await act(async () => {
      await register({
        username: "newuser",
        email: "new@example.com",
        password: "password123",
        firstName: "New",
        lastName: "User",
      }).unwrap();
    });

    expect(setAccessToken).toHaveBeenCalledWith("register-token");
    expect(connectSocket).toHaveBeenCalled();
    expect(store.getState().auth.user).toEqual(user);
  });

  it("refresh sets token and fetches user profile", async () => {
    const store = createStore();
    const user = mockAuthUser();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: { user, accessToken: "refreshed-token" },
          message: "Refreshed",
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { user } }));
    vi.stubGlobal("fetch", fetch);

    const { result } = renderHook(() => useRefreshMutation(), { wrapper: createWrapper(store) });
    const [refresh] = result.current;

    await act(async () => {
      await refresh().unwrap();
    });

    expect(setAccessToken).toHaveBeenCalledWith("refreshed-token");
    expect(connectSocket).toHaveBeenCalled();
    expect(store.getState().auth.status).toBe("authenticated");

    await waitFor(() => expect(store.getState().auth.user).toEqual(user));
  });

  it("refresh failure clears token and marks unauthenticated", async () => {
    const store = createStore();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: false, message: "Invalid session" }, 401),
      ),
    );

    const { result } = renderHook(() => useRefreshMutation(), { wrapper: createWrapper(store) });
    const [refresh] = result.current;

    await expect(refresh().unwrap()).rejects.toBeTruthy();

    expect(setAccessToken).toHaveBeenCalledWith(null);
    expect(store.getState().auth.status).toBe("unauthenticated");
  });

  it("getMe sets the user on success", async () => {
    const store = createStore();
    const user = mockAuthUser();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ success: true, data: { user } })),
    );

    const { result } = renderHook(() => useGetMeQuery(), { wrapper: createWrapper(store) });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual({ user });
    expect(store.getState().auth.user).toEqual(user);
  });

  it("getMe keeps state stable on failure", async () => {
    const store = createStore();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ success: false, message: "Not found" }, 404)),
    );

    const { result } = renderHook(() => useGetMeQuery(), { wrapper: createWrapper(store) });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBeDefined();
    expect(store.getState().auth.user).toBeNull();
  });

  it("updateMe sets the user on success", async () => {
    const store = createStore();
    const user = mockAuthUser({ firstName: "Updated" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ success: true, data: { user } })),
    );

    const { result } = renderHook(() => useUpdateMeMutation(), { wrapper: createWrapper(store) });
    const [updateMe] = result.current;

    await act(async () => {
      await updateMe(new FormData()).unwrap();
    });

    expect(store.getState().auth.user).toEqual(user);
  });

  it("logout clears token, disconnects socket and resets state", async () => {
    const store = createStore({ auth: { status: "authenticated", user: mockAuthUser() } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ success: true, data: {} })));

    const { result } = renderHook(() => useLogoutMutation(), { wrapper: createWrapper(store) });
    const [logout] = result.current;

    await act(async () => {
      await logout().unwrap();
    });

    expect(setAccessToken).toHaveBeenCalledWith(null);
    expect(disconnectSocket).toHaveBeenCalled();
    expect(store.getState().auth.status).toBe("unauthenticated");
    expect(store.getState().auth.user).toBeNull();
  });
});
