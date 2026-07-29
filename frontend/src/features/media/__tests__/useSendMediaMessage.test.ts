import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSendMediaMessage } from "../hooks/useSendMediaMessage";
import { uploadFileToSignedUrl } from "../utils/upload-file";
import { mockConversationMessage } from "@/__tests__/mocks/data";
import type { CreateUploadUrlResponse } from "../types/media.types";

vi.mock("@/features/media/api/media.api");
vi.mock("@/features/conversations/api/conversations.api");
vi.mock("../utils/upload-file");

import * as mediaApi from "@/features/media/api/media.api";
import * as conversationsApi from "@/features/conversations/api/conversations.api";

const mockUpload: CreateUploadUrlResponse = {
  uploadUrl: "https://storage.example.com/upload/123",
  method: "PUT",
  objectKey: "chat-attachment/user_123/file.png",
  expiresAt: new Date().toISOString(),
};

describe("useSendMediaMessage", () => {
  let createUploadUrlTrigger: ReturnType<typeof vi.fn>;
  let sendMessageTrigger: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();

    createUploadUrlTrigger = vi.fn().mockReturnValue({
      unwrap: vi.fn().mockResolvedValue(mockUpload),
    });
    vi.mocked(mediaApi.useCreateUploadUrlMutation).mockReturnValue([
      createUploadUrlTrigger,
      { isLoading: false, error: null },
    ] as any);

    const sentMessage = mockConversationMessage({ id: "msg_media", type: "image" });
    sendMessageTrigger = vi.fn().mockReturnValue({
      unwrap: vi.fn().mockResolvedValue(sentMessage),
    });
    vi.mocked(conversationsApi.useSendMessageMutation).mockReturnValue([
      sendMessageTrigger,
      { isLoading: false, error: null },
    ] as any);

    vi.mocked(uploadFileToSignedUrl).mockResolvedValue({
      objectKey: mockUpload.objectKey,
      sizeBytes: 12,
    });
  });

  it("uploads a file and sends a media message", async () => {
    const { result } = renderHook(() => useSendMediaMessage({ conversationId: "conv_123" }));

    const file = new File(["file contents"], "test.png", { type: "image/png" });
    let message: Awaited<ReturnType<typeof result.current.sendMediaMessage>>;

    await act(async () => {
      message = await result.current.sendMediaMessage(file, { type: "image", contentType: "image/png" });
    });

    expect(message).toMatchObject({ id: "msg_media", type: "image" });
    expect(createUploadUrlTrigger).toHaveBeenCalledWith(
      expect.objectContaining({ category: "chat-attachment", contentType: "image/png" }),
    );
    expect(sendMessageTrigger).toHaveBeenCalledWith(
      expect.objectContaining({
        conversationId: "conv_123",
        type: "image",
        media: { url: mockUpload.objectKey, mimeType: "image/png", sizeBytes: 12 },
      }),
    );
  });

  it("rejects files larger than 25 MB", async () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useSendMediaMessage({ conversationId: "conv_123", onError }));

    const largeFile = new File([new ArrayBuffer(26 * 1024 * 1024)], "large.png", { type: "image/png" });
    let message: Awaited<ReturnType<typeof result.current.sendMediaMessage>>;

    await act(async () => {
      message = await result.current.sendMediaMessage(largeFile, { type: "image", contentType: "image/png" });
    });

    expect(message).toBeUndefined();
    expect(onError).toHaveBeenCalledWith("File is too large. Maximum size is 25 MB.");
    expect(createUploadUrlTrigger).not.toHaveBeenCalled();
  });

  it("rejects explicit video type uploads", async () => {
    const onError = vi.fn();
    const { result } = renderHook(() => useSendMediaMessage({ conversationId: "conv_123", onError }));

    const file = new File(["video contents"], "clip.mp4", { type: "video/mp4" });
    let message: Awaited<ReturnType<typeof result.current.sendMediaMessage>>;

    await act(async () => {
      message = await result.current.sendMediaMessage(file, { type: "video", contentType: "video/mp4" });
    });

    expect(message).toBeUndefined();
    expect(onError).toHaveBeenCalledWith("Video uploads are not supported yet.");
    expect(createUploadUrlTrigger).not.toHaveBeenCalled();
  });

  it("reports upload failures through onError", async () => {
    vi.mocked(uploadFileToSignedUrl).mockRejectedValue(new Error("Network error"));
    const onError = vi.fn();
    const { result } = renderHook(() => useSendMediaMessage({ conversationId: "conv_123", onError }));

    const file = new File(["file contents"], "test.png", { type: "image/png" });
    let message: Awaited<ReturnType<typeof result.current.sendMediaMessage>>;

    await act(async () => {
      message = await result.current.sendMediaMessage(file, { type: "image", contentType: "image/png" });
    });

    expect(message).toBeUndefined();
    expect(onError).toHaveBeenCalledWith("Network error");
  });
});
