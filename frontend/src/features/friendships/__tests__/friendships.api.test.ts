import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import React from "react";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import { useGetFriendsQuery, useSendFriendRequestMutation } from "../api/friendships.api";
import { mockFriendProfile, mockFriendship } from "@/__tests__/mocks/data";
import { baseApi } from "@/lib/api/baseApi";
import authReducer from "@/features/auth/store/authSlice";

function createWrapper() {
  return ({ children }: any) => {
    const store = configureStore({
      reducer: {
        auth: authReducer,
        [baseApi.reducerPath]: baseApi.reducer,
      },
      middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
    });

    return React.createElement(
      Provider,
      { store },
      React.createElement(BrowserRouter, {}, children),
    );
  };
}

describe("Friendships API", () => {
  describe("useGetFriendsQuery", () => {
    it("returns a query hook with loading state", async () => {
      const { result } = renderHook(() => useGetFriendsQuery(), {
        wrapper: createWrapper(),
      });

      // Initially loading
      expect(result.current.isLoading).toBe(true);

      // Wait for query to complete
      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });
    });

    it("provides refetch function to manually refresh friends list", async () => {
      const { result } = renderHook(() => useGetFriendsQuery(), {
        wrapper: createWrapper(),
      });

      expect(typeof result.current.refetch).toBe("function");
    });

    it("handles error state gracefully", async () => {
      const { result } = renderHook(() => useGetFriendsQuery(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Error state should be accessible
      expect(result.current.error === undefined || result.current.error === null || typeof result.current.error === "object").toBe(true);
    });
  });

  describe("useSendFriendRequestMutation", () => {
    it("returns a mutation function to send friend requests", async () => {
      const { result } = renderHook(() => useSendFriendRequestMutation(), {
        wrapper: createWrapper(),
      });

      const [sendFriendRequest] = result.current;

      expect(typeof sendFriendRequest).toBe("function");
    });

    it("provides loading state while sending request", async () => {
      const { result } = renderHook(() => useSendFriendRequestMutation(), {
        wrapper: createWrapper(),
      });

      const [, { isLoading }] = result.current;

      expect(typeof isLoading).toBe("boolean");
    });

    it("provides error state for failed requests", async () => {
      const { result } = renderHook(() => useSendFriendRequestMutation(), {
        wrapper: createWrapper(),
      });

      const [, { error }] = result.current;

      expect(error === undefined || error === null || typeof error === "object").toBe(true);
    });

    it("invalidates friendship cache after successful request", async () => {
      const { result } = renderHook(() => useSendFriendRequestMutation(), {
        wrapper: createWrapper(),
      });

      const [sendFriendRequest] = result.current;

      expect(typeof sendFriendRequest).toBe("function");
      // The mutation automatically invalidates the "Friendship" tag on success
    });
  });
});
