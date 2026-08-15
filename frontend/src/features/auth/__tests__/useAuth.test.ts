import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { act } from "react";
import React from "react";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import { useAuth } from "../hooks/useAuth";
import { baseApi } from "@/lib/api/baseApi";
import authReducer from "../store/authSlice";
import { mockAuthUser } from "@/__tests__/mocks/data";

const loginMutation = vi.fn();
const registerMutation = vi.fn();
const logoutMutation = vi.fn();

vi.mock("../api/auth.api", () => ({
  useLoginMutation: vi.fn(() => [loginMutation, { isLoading: false }]),
  useRegisterMutation: vi.fn(() => [registerMutation, { isLoading: false }]),
  useLogoutMutation: vi.fn(() => [logoutMutation, { isLoading: false }]),
}));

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

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loginMutation.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) });
    registerMutation.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) });
    logoutMutation.mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) });
  });

  it("returns checking state initially", () => {
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    expect(result.current.status).toBe("checking");
    expect(result.current.user).toBeNull();
    expect(result.current.isLoading).toBe(true);
  });

  it("exposes the authenticated user", () => {
    const user = mockAuthUser();
    const store = createStore({ auth: { status: "authenticated", user } });
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper(store) });

    expect(result.current.status).toBe("authenticated");
    expect(result.current.user).toEqual(user);
    expect(result.current.isLoading).toBe(false);
  });

  it("calls the login mutation", async () => {
    const payload = { email: "test@example.com", password: "password" };
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.login(payload);
    });

    expect(loginMutation).toHaveBeenCalledWith(payload);
  });

  it("calls the register mutation", async () => {
    const payload = {
      username: "newuser",
      email: "new@example.com",
      password: "password123",
    };
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.register(payload);
    });

    expect(registerMutation).toHaveBeenCalledWith(payload);
  });

  it("calls the logout mutation", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() });

    await act(async () => {
      await result.current.logout();
    });

    expect(logoutMutation).toHaveBeenCalled();
  });
});
