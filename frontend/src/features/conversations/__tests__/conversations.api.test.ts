import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { act } from "react";
import React from "react";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import {
  useGetConversationsQuery,
  useGetMessagesQuery,
  useSendMessageMutation,
  useCreateConversationMutation,
} from "../api/conversations.api";
import { baseApi } from "@/lib/api/baseApi";
import authReducer from "@/features/auth/store/authSlice";
import { mockConversation, mockConversationMessage } from "@/__tests__/mocks/data";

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

describe("conversationsApi", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches and transforms the conversation list", async () => {
    const conversation = mockConversation();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: { conversations: [conversation] } }),
      ),
    );

    const { result } = renderHook(() => useGetConversationsQuery(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual([conversation]);
  });

  it("fetches messages and the hasMore flag", async () => {
    const message = mockConversationMessage();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          success: true,
          data: { messages: [message], hasMore: true },
        }),
      ),
    );

    const { result } = renderHook(() => useGetMessagesQuery("conv_001"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual({ messages: [message], hasMore: true });
  });

  it("sends a message and returns the created message", async () => {
    const message = mockConversationMessage();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: { message } }),
      ),
    );

    const { result } = renderHook(() => useSendMessageMutation(), {
      wrapper: createWrapper(),
    });
    const [sendMessage] = result.current;

    const sent = await act(async () => {
      return sendMessage({
        conversationId: "conv_001",
        content: "Hello",
      }).unwrap();
    });

    expect(sent).toEqual(message);
  });

  it("creates a direct conversation and returns it", async () => {
    const conversation = mockConversation({ type: "direct" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: { conversation } }),
      ),
    );

    const { result } = renderHook(() => useCreateConversationMutation(), {
      wrapper: createWrapper(),
    });
    const [createConversation] = result.current;

    const created = await act(async () => {
      return createConversation({ type: "direct", targetUserId: "user_456" }).unwrap();
    });

    expect(created).toEqual(conversation);
  });

  it("creates a group conversation and returns it", async () => {
    const conversation = mockConversation({ type: "group", name: "Group" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: { conversation } }),
      ),
    );

    const { result } = renderHook(() => useCreateConversationMutation(), {
      wrapper: createWrapper(),
    });
    const [createConversation] = result.current;

    const created = await act(async () => {
      return createConversation({
        type: "group",
        name: "Group",
        participantIds: ["user_456"],
        allowHistoryForNewMembers: true,
      }).unwrap();
    });

    expect(created).toEqual(conversation);
  });
});
