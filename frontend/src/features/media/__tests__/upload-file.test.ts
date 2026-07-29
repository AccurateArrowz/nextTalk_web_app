import { describe, it, expect, vi, beforeEach } from "vitest";
import { uploadFileToSignedUrl } from "../utils/upload-file";
import type { CreateUploadUrlResponse } from "../types/media.types";

const mockUpload: CreateUploadUrlResponse = {
  uploadUrl: "https://storage.example.com/upload/123",
  method: "PUT",
  objectKey: "chat-attachment/user_123/test-file.png",
  expiresAt: new Date().toISOString(),
};

describe("uploadFileToSignedUrl", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("uploads the file to the signed URL and returns the object key and size", async () => {
    const file = new File(["file contents"], "test-file.png", { type: "image/png" });
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true } as Response);

    const result = await uploadFileToSignedUrl(file, "image/png", mockUpload);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      mockUpload.uploadUrl,
      expect.objectContaining({
        method: "PUT",
        headers: { "Content-Type": "image/png" },
        body: file,
      }),
    );
    expect(result).toEqual({ objectKey: mockUpload.objectKey, sizeBytes: file.size });
  });

  it("throws the response text when the upload fails", async () => {
    const file = new File(["file contents"], "test-file.png", { type: "image/png" });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      text: vi.fn().mockResolvedValue("Upload denied"),
    } as unknown as Response);

    await expect(uploadFileToSignedUrl(file, "image/png", mockUpload)).rejects.toThrow("Upload denied");
  });

  it("throws a generic error when the response text cannot be read", async () => {
    const file = new File(["file contents"], "test-file.png", { type: "image/png" });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      text: vi.fn().mockRejectedValue(new Error("read failed")),
    } as unknown as Response);

    await expect(uploadFileToSignedUrl(file, "image/png", mockUpload)).rejects.toThrow("Upload failed");
  });
});
