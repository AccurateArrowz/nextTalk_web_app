import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { act } from "react";
import React from "react";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import { useGetFriendsQuery, useSendFriendRequestMutation } from "../api/friendships.api";
import { baseApi } from "@/lib/api/baseApi";
import authReducer from "@/features/auth/store/authSlice";
import { mockFriendProfile, mockFriendship } from "@/__tests__/mocks/data";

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

describe("friendshipsApi with mocked responses", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches and transforms friends list", async () => {
    const friend = mockFriendProfile();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: { friends: [friend] } }),
      ),
    );

    const { result } = renderHook(() => useGetFriendsQuery(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual([friend]);
  });

  it("sends a friend request and returns the friendship", async () => {
    const friendship = mockFriendship();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: { friendship } }),
      ),
    );

    const { result } = renderHook(() => useSendFriendRequestMutation(), {
      wrapper: createWrapper(),
    });
    const [sendFriendRequest] = result.current;

    const data = await act(async () => {
      return sendFriendRequest("user_456").unwrap();
    });

    expect(data).toEqual(friendship);
  });
});
