import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "@/__tests__/test-app.js";
import { createTestUser, authHeader, generateNonExistentId } from "@/__tests__/helpers/auth.helper.js";
import { friendshipService } from "@features/friendships/friendship.service.js";

describe("Conversation Routes (integration)", () => {
  describe("POST /conversations (create group)", () => {
    it("should create a group conversation with valid participants", async () => {
      const { user: creator, accessToken: creatorToken } = await createTestUser({
        username: "creator"
      });
      const { user: user2 } = await createTestUser({ username: "user2" });
      const { user: user3 } = await createTestUser({ username: "user3" });

      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(creatorToken))
        .send({
          type: "group",
          name: "Test Group",
          participantIds: [user2.id, user3.id],
          allowHistoryForNewMembers: true
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.conversation).toBeDefined();
      expect(res.body.data.conversation.type).toBe("group");
      expect(res.body.data.conversation.name).toBe("Test Group");
      expect(res.body.data.conversation.participants.length).toBe(3); // creator + 2 others
      expect(res.body.data.conversation.allowHistoryForNewMembers).toBe(true);
      expect(res.body.message).toBe("Conversation created");
    });

    it("should automatically add creator as admin", async () => {
      const { user: creator, accessToken: creatorToken } = await createTestUser();
      const { user: user2 } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(creatorToken))
        .send({
          type: "group",
          name: "Admin Test",
          participantIds: [user2.id]
        });

      expect(res.status).toBe(201);
      const creatorParticipant = res.body.data.conversation.participants.find(
        (p: any) => p.userId === creator.id
      );
      expect(creatorParticipant.role).toBe("admin");
    });

    it("should reject group with less than 2 participants", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(accessToken))
        .send({
          type: "group",
          name: "Invalid Group",
          participantIds: []
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("at least 2 participants");
    });

    it("should reject group with nonexistent participant", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(accessToken))
        .send({
          type: "group",
          name: "Invalid Group",
          participantIds: [generateNonExistentId()]
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("should reject group without name", async () => {
      const { user: user2, accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(accessToken))
        .send({
          type: "group",
          participantIds: [user2.id]
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject group without participantIds", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(accessToken))
        .send({
          type: "group",
          name: "Test"
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .post("/api/v1/conversations")
        .send({
          type: "group",
          name: "Test",
          participantIds: ["some-id"]
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("POST /conversations (create/get direct DM)", () => {
    it("should create a direct conversation between friends", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser({
        username: "user1"
      });
      const { user: user2, accessToken: token2 } = await createTestUser({
        username: "user2"
      });

      // Make them friends first
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      // Now create direct conversation
      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.conversation.type).toBe("direct");
      expect(res.body.data.conversation.participants.length).toBe(2);
    });

    it("should return existing direct conversation (idempotency)", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser({
        username: "user1"
      });
      const { user: user2, accessToken: token2 } = await createTestUser({
        username: "user2"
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

      // Create conversation first time
      const res1 = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId1 = res1.body.data.conversation.id;

      // Create again (should return same conversation)
      const res2 = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      const conversationId2 = res2.body.data.conversation.id;

      expect(res2.status).toBe(200);
      expect(conversationId1).toBe(conversationId2);
    });

    it("should reject direct conversation with non-friend", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2 } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("friend request");
    });

    it("should reject direct conversation with self", async () => {
      const { user, accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(accessToken))
        .send({
          type: "direct",
          targetUserId: user.id
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject direct conversation without targetUserId", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(accessToken))
        .send({
          type: "direct"
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject direct conversation with nonexistent user", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(accessToken))
        .send({
          type: "direct",
          targetUserId: generateNonExistentId()
        });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .post("/api/v1/conversations")
        .send({
          type: "direct",
          targetUserId: "some-id"
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /conversations (list user's conversations)", () => {
    it("should list all conversations for authenticated user", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser({
        username: "user1"
      });
      const { user: user2, accessToken: token2 } = await createTestUser({
        username: "user2"
      });
      const { user: user3 } = await createTestUser({ username: "user3" });

      // Make friends
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      // Create a direct conversation
      await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "direct",
          targetUserId: user2.id
        });

      // Create a group conversation
      await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({
          type: "group",
          name: "Group",
          participantIds: [user2.id, user3.id]
        });

      const res = await request(app)
        .get("/api/v1/conversations")
        .set(authHeader(token1));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.conversations)).toBe(true);
      expect(res.body.data.conversations.length).toBe(2);
    });

    it("should return empty list if no conversations", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .get("/api/v1/conversations")
        .set(authHeader(accessToken));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.conversations).toEqual([]);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).get("/api/v1/conversations");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /conversations/:id (get single conversation)", () => {
    it("should return a single conversation for participant", async () => {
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
        .get(`/api/v1/conversations/${conversationId}`)
        .set(authHeader(token1));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.conversation.id).toBe(conversationId);
    });

    it("should reject non-participant accessing conversation", async () => {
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
        .get(`/api/v1/conversations/${conversationId}`)
        .set(authHeader(token3));

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).get("/api/v1/conversations/some-id");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("should return 404 for nonexistent conversation", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .get(`/api/v1/conversations/${generateNonExistentId()}`)
        .set(authHeader(accessToken));

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe("POST /conversations/:id/participants (invite participant)", () => {
    it("should invite a user to group conversation (admin only)", async () => {
      const { user: admin, accessToken: adminToken } = await createTestUser();
      const { user: user2 } = await createTestUser();
      const { user: newUser } = await createTestUser();

      // Create group conversation
      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(adminToken))
        .send({
          type: "group",
          name: "Test Group",
          participantIds: [user2.id]
        });

      const conversationId = createRes.body.data.conversation.id;

      // Invite new user
      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/participants`)
        .set(authHeader(adminToken))
        .send({ userId: newUser.id });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.conversation.participants.length).toBe(3);
    });

    it("should reject non-admin inviting user", async () => {
      const { user: admin, accessToken: adminToken } = await createTestUser();
      const { user: member, accessToken: memberToken } = await createTestUser();
      const { user: newUser } = await createTestUser();

      // Create group conversation
      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(adminToken))
        .send({
          type: "group",
          name: "Test Group",
          participantIds: [member.id]
        });

      const conversationId = createRes.body.data.conversation.id;

      // Try to invite as non-admin
      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/participants`)
        .set(authHeader(memberToken))
        .send({ userId: newUser.id });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it("should reject invitation without userId", async () => {
      const { user: admin, accessToken: adminToken } = await createTestUser();
      const { user: user2 } = await createTestUser();

      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(adminToken))
        .send({
          type: "group",
          name: "Test Group",
          participantIds: [user2.id]
        });

      const conversationId = createRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/conversations/${conversationId}/participants`)
        .set(authHeader(adminToken))
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .post("/api/v1/conversations/some-id/participants")
        .send({ userId: "some-user-id" });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("DELETE /conversations/:id/participants/:userId (remove participant)", () => {
    it("should remove a participant from group conversation (admin only)", async () => {
      const { user: admin, accessToken: adminToken } = await createTestUser();
      const { user: user2 } = await createTestUser();
      const { user: user3 } = await createTestUser();

      // Create group conversation
      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(adminToken))
        .send({
          type: "group",
          name: "Test Group",
          participantIds: [user2.id, user3.id]
        });

      const conversationId = createRes.body.data.conversation.id;

      // Remove user3
      const res = await request(app)
        .delete(`/api/v1/conversations/${conversationId}/participants/${user3.id}`)
        .set(authHeader(adminToken));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.conversation.participants.length).toBe(2);
    });

    it("should reject non-admin removing participant", async () => {
      const { user: admin, accessToken: adminToken } = await createTestUser();
      const { user: member, accessToken: memberToken } = await createTestUser();
      const { user: user3 } = await createTestUser();

      // Create group conversation
      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(adminToken))
        .send({
          type: "group",
          name: "Test Group",
          participantIds: [member.id, user3.id]
        });

      const conversationId = createRes.body.data.conversation.id;

      // Try to remove as non-admin
      const res = await request(app)
        .delete(`/api/v1/conversations/${conversationId}/participants/${user3.id}`)
        .set(authHeader(memberToken));

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).delete("/api/v1/conversations/some-id/participants/user-id");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("PATCH /conversations/:id/settings (toggle history)", () => {
    it("should toggle allowHistoryForNewMembers (admin only)", async () => {
      const { user: admin, accessToken: adminToken } = await createTestUser();
      const { user: user2 } = await createTestUser();

      // Create group conversation with history disabled
      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(adminToken))
        .send({
          type: "group",
          name: "Test Group",
          participantIds: [user2.id],
          allowHistoryForNewMembers: false
        });

      const conversationId = createRes.body.data.conversation.id;

      // Toggle to true
      const res = await request(app)
        .patch(`/api/v1/conversations/${conversationId}/settings`)
        .set(authHeader(adminToken))
        .send({ allowHistoryForNewMembers: true });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.conversation.allowHistoryForNewMembers).toBe(true);
    });

    it("should reject non-admin updating settings", async () => {
      const { user: admin, accessToken: adminToken } = await createTestUser();
      const { user: member, accessToken: memberToken } = await createTestUser();

      // Create group conversation
      const createRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(adminToken))
        .send({
          type: "group",
          name: "Test Group",
          participantIds: [member.id]
        });

      const conversationId = createRes.body.data.conversation.id;

      // Try to update as non-admin
      const res = await request(app)
        .patch(`/api/v1/conversations/${conversationId}/settings`)
        .set(authHeader(memberToken))
        .send({ allowHistoryForNewMembers: true });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .patch("/api/v1/conversations/some-id/settings")
        .send({ allowHistoryForNewMembers: true });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /conversations/:id/messages (paginated history)", () => {
    it("should return paginated message history", async () => {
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

      // Send a few messages
      await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({ content: "Hello" });

      await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token2))
        .send({ content: "Hi there" });

      // Get messages
      const res = await request(app)
        .get(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.messages)).toBe(true);
      expect(res.body.data.messages.length).toBe(2);
    });

    it("should support pagination parameters", async () => {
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

      // Send messages
      for (let i = 0; i < 5; i++) {
        await request(app)
          .post(`/api/v1/conversations/${conversationId}/messages`)
          .set(authHeader(token1))
          .send({ content: `Message ${i}` });
      }

      // Get with limit
      const res = await request(app)
        .get(`/api/v1/conversations/${conversationId}/messages?limit=2`)
        .set(authHeader(token1));

      expect(res.status).toBe(200);
      expect(res.body.data.messages.length).toBeLessThanOrEqual(2);
    });

    it("should reject non-participant accessing messages", async () => {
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
        .get(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token3));

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).get("/api/v1/conversations/some-id/messages");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
