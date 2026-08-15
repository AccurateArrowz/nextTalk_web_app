import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { act } from "react";
import React from "react";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import {
  useCreateUploadUrlMutation,
  useGetMessageMediaUrlQuery,
  useLazyGetMessageMediaUrlQuery,
} from "../api/media.api";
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

describe("mediaApi", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("creates an upload URL and returns the response", async () => {
    const upload = {
      uploadUrl: "https://s3.example/upload",
      method: "PUT" as const,
      objectKey: "key-1",
      expiresAt: new Date().toISOString(),
    };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: upload }),
      ),
    );

    const { result } = renderHook(() => useCreateUploadUrlMutation(), {
      wrapper: createWrapper(),
    });
    const [createUploadUrl] = result.current;

    const data = await act(async () => {
      return createUploadUrl({
        category: "chat-attachment",
        contentType: "image/png",
        fileName: "photo.png",
        fileSize: 1234,
      }).unwrap();
    });

    expect(data).toEqual(upload);
  });

  it("fetches a media read URL", async () => {
    const media = { readUrl: "https://s3.example/read", expiresAt: new Date().toISOString() };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: media }),
      ),
    );

    const { result } = renderHook(
      () => useGetMessageMediaUrlQuery({ conversationId: "conv_001", messageId: "msg_001" }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.data).toEqual(media);
  });

  it("triggers a lazy media read URL fetch", async () => {
    const media = { readUrl: "https://s3.example/read", expiresAt: new Date().toISOString() };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({ success: true, data: media }),
      ),
    );

    const { result } = renderHook(() => useLazyGetMessageMediaUrlQuery(), {
      wrapper: createWrapper(),
    });
    const [trigger] = result.current;

    const data = await act(async () => {
      return trigger({ conversationId: "conv_001", messageId: "msg_001" }).unwrap();
    });

    expect(data).toEqual(media);
  });
});
