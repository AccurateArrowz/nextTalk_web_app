import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { app } from "@/__tests__/test-app.js";
import { createTestUser, authHeader } from "@/__tests__/helpers/auth.helper.js";
import { createMockStorageProvider } from "@/__tests__/helpers/mock-storage-provider.js";

// Mock the storage provider factory before importing the service
vi.mock("@features/media/providers/storage-provider.factory.ts", () => {
  return {
    getStorageProvider: vi.fn(() => createMockStorageProvider())
  };
});

describe("Media Routes (integration)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /media/upload-url", () => {
    it("should return signed upload URL for avatar", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "avatar",
          contentType: "image/jpeg",
          fileName: "profile.jpg",
          fileSize: 2048
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.uploadUrl).toBeDefined();
      expect(res.body.data.method).toBe("PUT");
      expect(res.body.data.objectKey).toBeDefined();
      expect(res.body.data.expiresAt).toBeDefined();
      expect(res.body.message).toBe("Upload URL created");
    });

    it("should return signed upload URL for chat attachment", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "chat-attachment",
          contentType: "image/png",
          fileName: "screenshot.png",
          fileSize: 1024
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.uploadUrl).toBeDefined();
      expect(res.body.data.method).toBe("PUT");
    });

    it("should accept upload URL request without optional fields", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "avatar",
          contentType: "image/jpeg"
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.uploadUrl).toBeDefined();
    });

    it("should reject invalid content-type for avatar", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "avatar",
          contentType: "video/mp4",
          fileSize: 1024
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("not allowed");
    });

    it("should reject invalid content-type for chat-attachment", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "chat-attachment",
          contentType: "application/exe",
          fileSize: 1024
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject file size exceeding avatar limit", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "avatar",
          contentType: "image/jpeg",
          fileSize: 10 * 1024 * 1024 // 10MB, limit is 5MB
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("exceeds");
    });

    it("should reject file size exceeding chat-attachment limit", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "chat-attachment",
          contentType: "image/jpeg",
          fileSize: 50 * 1024 * 1024 // 50MB, limit is 25MB
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("exceeds");
    });

    it("should reject invalid category", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "invalid-category",
          contentType: "image/jpeg",
          fileSize: 1024
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject missing category", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          contentType: "image/jpeg",
          fileSize: 1024
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject missing contentType", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "avatar",
          fileSize: 1024
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .send({
          category: "avatar",
          contentType: "image/jpeg",
          fileSize: 1024
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("should support all allowed avatar content types", async () => {
      const { accessToken } = await createTestUser();
      const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];

      for (const contentType of allowedTypes) {
        const res = await request(app)
          .post("/api/v1/media/upload-url")
          .set(authHeader(accessToken))
          .send({
            category: "avatar",
            contentType,
            fileSize: 1024
          });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
      }
    });

    it("should support all allowed chat-attachment content types", async () => {
      const { accessToken } = await createTestUser();
      const allowedTypes = [
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "audio/mpeg",
        "audio/webm",
        "audio/ogg",
        "audio/wav",
        "video/mp4",
        "video/webm",
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ];

      for (const contentType of allowedTypes) {
        const res = await request(app)
          .post("/api/v1/media/upload-url")
          .set(authHeader(accessToken))
          .send({
            category: "chat-attachment",
            contentType,
            fileSize: 1024
          });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
      }
    });

    it("should generate unique object keys", async () => {
      const { accessToken } = await createTestUser();

      const res1 = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "avatar",
          contentType: "image/jpeg",
          fileSize: 1024
        });

      const res2 = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "avatar",
          contentType: "image/jpeg",
          fileSize: 1024
        });

      expect(res1.body.data.objectKey).not.toBe(res2.body.data.objectKey);
    });

    it("should return valid expiration time", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "avatar",
          contentType: "image/jpeg",
          fileSize: 1024
        });

      expect(res.status).toBe(201);
      const expiresAt = new Date(res.body.data.expiresAt);
      const now = new Date();
      expect(expiresAt.getTime()).toBeGreaterThan(now.getTime());
    });

    it("should handle edge case: file size at limit", async () => {
      const { accessToken } = await createTestUser();

      // Avatar limit is 5MB
      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "avatar",
          contentType: "image/jpeg",
          fileSize: 5 * 1024 * 1024
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it("should handle edge case: file size just over limit", async () => {
      const { accessToken } = await createTestUser();

      // Avatar limit is 5MB
      const res = await request(app)
        .post("/api/v1/media/upload-url")
        .set(authHeader(accessToken))
        .send({
          category: "avatar",
          contentType: "image/jpeg",
          fileSize: 5 * 1024 * 1024 + 1
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });
});
