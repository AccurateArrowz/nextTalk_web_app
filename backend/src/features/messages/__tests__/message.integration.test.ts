import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "@/__tests__/test-app.js";
import { createTestUser, authHeader } from "@/__tests__/helpers/auth.helper.js";

describe("Message Routes (integration)", () => {
  describe("POST /conversations/:id/messages (send text message)", () => {
    it("should send a text message to conversation", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      // Send message
      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          content: "Hello, this is a test message"
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.message).toBeDefined();
      expect(res.body.data.message.content).toBe("Hello, this is a test message");
      expect(res.body.data.message.type).toBe("text");
      expect(res.body.data.message.senderId).toBe(user1.id);
      expect(res.body.message).toBe("Message sent");
    });

    it("should trim whitespace from text message", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          content: "   Hello   "
        });

      expect(res.status).toBe(201);
      expect(res.body.data.message.content).toBe("Hello");
    });

    it("should reject text message without content", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          type: "text"
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("content");
    });

    it("should reject empty text message", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          content: "   "
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject message from non-conversation member", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();
      const { accessToken: token3 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token3))
        .send({
          content: "Unauthorized message"
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .post("/api/v1/conversations/some-id/messages")
        .send({
          content: "Hello"
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("POST /conversations/:id/messages (send media message)", () => {
    it("should send an image message", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          type: "image",
          media: {
            url: "https://example.com/image.jpg",
            mimeType: "image/jpeg",
            sizeBytes: 1024,
            width: 800,
            height: 600
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.message.type).toBe("image");
      expect(res.body.data.message.media).toBeDefined();
      expect(res.body.data.message.media.url).toBe("https://example.com/image.jpg");
    });

    it("should send a video message", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          type: "video",
          media: {
            url: "https://example.com/video.mp4",
            mimeType: "video/mp4",
            sizeBytes: 5242880,
            width: 1920,
            height: 1080,
            durationSeconds: 120,
            thumbnailUrl: "https://example.com/thumb.jpg"
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.data.message.type).toBe("video");
      expect(res.body.data.message.media.durationSeconds).toBe(120);
    });

    it("should send an audio message", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          type: "audio",
          media: {
            url: "https://example.com/audio.mp3",
            mimeType: "audio/mpeg",
            sizeBytes: 2097152,
            durationSeconds: 180
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.data.message.type).toBe("audio");
    });

    it("should send a file message", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          type: "file",
          media: {
            url: "https://example.com/document.pdf",
            mimeType: "application/pdf",
            sizeBytes: 1048576
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.data.message.type).toBe("file");
    });

    it("should reject media message without media.url", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          type: "image",
          media: {
            mimeType: "image/jpeg",
            sizeBytes: 1024
          }
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("media");
    });

    it("should reject message if recipient blocks non-friends", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser({
        allowMessageFromNonFriends: false
      });

      // Make friends
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      // Now unfriend
      await request(app)
        .delete(`/api/v1/friends/${user2.id}`)
        .set(authHeader(token1));

      // Try to send message
      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          content: "Hello"
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("does not accept messages");
    });
  });

  describe("PATCH /conversations/:id/messages/:messageId/read (mark as read)", () => {
    it("should mark a message as read", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      // Send message from user1
      const msgRes = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          content: "Hello"
        });

      const messageId = msgRes.body.data.message.id;

      // Mark as read by user2
      const res = await request(app)
        .patch(`/api/v1/conversations/${conversationId}/messages/${messageId}/read`)
        .set(authHeader(token2));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe("Message marked as read");
    });

    it("should not duplicate read receipts", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const msgRes = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          content: "Hello"
        });

      const messageId = msgRes.body.data.message.id;

      // Mark as read twice
      await request(app)
        .patch(`/api/v1/conversations/${conversationId}/messages/${messageId}/read`)
        .set(authHeader(token2));

      const res = await request(app)
        .patch(`/api/v1/conversations/${conversationId}/messages/${messageId}/read`)
        .set(authHeader(token2));

      expect(res.status).toBe(200);
      // Should still succeed without error
    });

    it("should reject if not conversation member", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();
      const { accessToken: token3 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const msgRes = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          content: "Hello"
        });

      const messageId = msgRes.body.data.message.id;

      const res = await request(app)
        .patch(`/api/v1/conversations/${conversationId}/messages/${messageId}/read`)
        .set(authHeader(token3));

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).patch(
        "/api/v1/conversations/some-id/messages/msg-id/read"
      );

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /conversations/:id/messages/:messageId/media-url (signed read URL)", () => {
    it("should return signed read URL for message media", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      // Send media message
      const msgRes = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          type: "image",
          media: {
            url: `chat-attachment/${user1.id}/test-image.jpg`,
            mimeType: "image/jpeg",
            sizeBytes: 1024
          }
        });

      const messageId = msgRes.body.data.message.id;

      // Get signed read URL
      const res = await request(app)
        .get(`/api/v1/conversations/${conversationId}/messages/${messageId}/media-url`)
        .set(authHeader(token2));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.readUrl).toBeDefined();
      expect(res.body.data.expiresAt).toBeDefined();
    });

    it("should reject if not conversation member", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();
      const { accessToken: token3 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      const msgRes = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          type: "image",
          media: {
            url: "https://example.com/image.jpg",
            mimeType: "image/jpeg",
            sizeBytes: 1024
          }
        });

      const messageId = msgRes.body.data.message.id;

      const res = await request(app)
        .get(`/api/v1/conversations/${conversationId}/messages/${messageId}/media-url`)
        .set(authHeader(token3));

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("should reject if message has no media", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();

      // Make friends and create conversation
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId = createRes.body.data.conversation.id;

      // Send text message (no media)
      const msgRes = await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({
          content: "Hello"
        });

      const messageId = msgRes.body.data.message.id;

      const res = await request(app)
        .get(`/api/v1/conversations/${conversationId}/messages/${messageId}/media-url`)
        .set(authHeader(token2));

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).get(
        "/api/v1/conversations/some-id/messages/msg-id/media-url"
      );

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
