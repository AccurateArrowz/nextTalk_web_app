import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { act } from "react";
import React from "react";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import { useSearchUsersQuery, useLazySearchUsersQuery } from "../api/users.api";
import { baseApi } from "@/lib/api/baseApi";
import authReducer from "@/features/auth/store/authSlice";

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

function createWrapper(store = createStore()) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(
      Provider,
      { store },
      React.createElement(BrowserRouter, {}, children),
    );
  };
}

describe("usersApi", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("searches and transforms the user list", async () => {
    const users = [
      { id: "u1", username: "alice", firstName: "Alice", lastName: null, avatarUrl: null },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: { users } }),
      ),
    );

    const { result } = renderHook(() => useSearchUsersQuery("ali"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual(users);
  });

  it("triggers a lazy search manually", async () => {
    const users = [
      { id: "u2", username: "bob", firstName: "Bob", lastName: null, avatarUrl: null },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: { users } }),
      ),
    );

    const { result } = renderHook(() => useLazySearchUsersQuery(), {
      wrapper: createWrapper(),
    });
    const [trigger] = result.current;

    const data = await act(async () => {
      return trigger("bob").unwrap();
    });

    expect(data).toEqual(users);
  });
});
