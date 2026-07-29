import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "@/__tests__/test-app.js";
import { createTestUser, authHeader, generateNonExistentId } from "@/__tests__/helpers/auth.helper.js";

describe("Friendship Routes (integration)", () => {
  describe("POST /friends/request", () => {
    it("should send friend request", async () => {
      const { accessToken: token1 } = await createTestUser({ username: "user1" });
      const { user: user2 } = await createTestUser({ username: "user2" });

      const res = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.friendship).toBeDefined();
      expect(res.body.data.friendship.status).toBe("pending");
    });

    it("should reject self-request", async () => {
      const { user, accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(accessToken))
        .send({ recipientId: user.id });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("yourself");
    });

    it("should reject duplicate request", async () => {
      const { accessToken: token1 } = await createTestUser({ username: "user1" });
      const { user: user2 } = await createTestUser({ username: "user2" });

      // First request
      await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      // Duplicate request
      const res = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("already pending");
    });

    it("should reject request to nonexistent user", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(accessToken))
        .send({ recipientId: generateNonExistentId() });

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("should reject request without recipientId", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(accessToken))
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .post("/api/v1/friends/request")
        .send({ recipientId: "some-id" });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("PATCH /friends/request/:id", () => {
    it("should accept friend request", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser({ username: "user1" });
      const { user: user2, accessToken: token2 } = await createTestUser({ username: "user2" });

      // User1 sends request to user2
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      const friendshipId = sendRes.body.data.friendship.id;

      // User2 accepts
      const res = await request(app)
        .patch(`/api/v1/friends/request/${friendshipId}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.friendship.status).toBe("accepted");
    });

    it("should decline friend request", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser({ username: "user1" });
      const { user: user2, accessToken: token2 } = await createTestUser({ username: "user2" });

      // User1 sends request to user2
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      const friendshipId = sendRes.body.data.friendship.id;

      // User2 declines
      const res = await request(app)
        .patch(`/api/v1/friends/request/${friendshipId}`)
        .set(authHeader(token2))
        .send({ action: "decline" });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain("declined");
    });

    it("should reject invalid action", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser({ username: "user1" });
      const { user: user2, accessToken: token2 } = await createTestUser({ username: "user2" });

      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      const friendshipId = sendRes.body.data.friendship.id;

      const res = await request(app)
        .patch(`/api/v1/friends/request/${friendshipId}`)
        .set(authHeader(token2))
        .send({ action: "invalid" });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .patch("/api/v1/friends/request/some-id")
        .send({ action: "accept" });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /friends", () => {
    it("should list accepted friends", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser({ username: "user1" });
      const { user: user2, accessToken: token2 } = await createTestUser({ username: "user2" });

      // Create and accept friendship
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      // List friends
      const res = await request(app)
        .get("/api/v1/friends")
        .set(authHeader(token1));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.friends)).toBe(true);
      expect(res.body.data.friends.length).toBe(1);
      expect(res.body.data.friends[0].id).toBe(user2.id);
    });

    it("should return empty list if no friends", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .get("/api/v1/friends")
        .set(authHeader(accessToken));

      expect(res.status).toBe(200);
      expect(res.body.data.friends).toEqual([]);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).get("/api/v1/friends");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /friends/requests/incoming", () => {
    it("should list incoming friend requests", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser({ username: "user1" });
      const { user: user2, accessToken: token2 } = await createTestUser({ username: "user2" });

      // User1 sends request to user2
      await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      // User2 lists incoming
      const res = await request(app)
        .get("/api/v1/friends/requests/incoming")
        .set(authHeader(token2));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.requests)).toBe(true);
      expect(res.body.data.requests.length).toBe(1);
      expect(res.body.data.requests[0].id).toBe(user1.id);
    });

    it("should return empty list if no incoming requests", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .get("/api/v1/friends/requests/incoming")
        .set(authHeader(accessToken));

      expect(res.status).toBe(200);
      expect(res.body.data.requests).toEqual([]);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).get("/api/v1/friends/requests/incoming");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /friends/requests/outgoing", () => {
    it("should list outgoing friend requests", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser({ username: "user1" });
      const { user: user2, accessToken: token2 } = await createTestUser({ username: "user2" });

      // User1 sends request to user2
      await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      // User1 lists outgoing
      const res = await request(app)
        .get("/api/v1/friends/requests/outgoing")
        .set(authHeader(token1));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.requests)).toBe(true);
      expect(res.body.data.requests.length).toBe(1);
      expect(res.body.data.requests[0].id).toBe(user2.id);
    });

    it("should return empty list if no outgoing requests", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .get("/api/v1/friends/requests/outgoing")
        .set(authHeader(accessToken));

      expect(res.status).toBe(200);
      expect(res.body.data.requests).toEqual([]);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).get("/api/v1/friends/requests/outgoing");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("DELETE /friends/:friendId", () => {
    it("should remove friend", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser({ username: "user1" });
      const { user: user2, accessToken: token2 } = await createTestUser({ username: "user2" });

      // Create and accept friendship
      const sendRes = await request(app)
        .post("/api/v1/friends/request")
        .set(authHeader(token1))
        .send({ recipientId: user2.id });

      await request(app)
        .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
        .set(authHeader(token2))
        .send({ action: "accept" });

      // Remove friend
      const res = await request(app)
        .delete(`/api/v1/friends/${user2.id}`)
        .set(authHeader(token1));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain("removed");
    });

    it("should reject removing nonexistent friendship", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .delete(`/api/v1/friends/${generateNonExistentId()}`)
        .set(authHeader(accessToken));

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).delete("/api/v1/friends/some-id");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("POST /friends/block", () => {
    it("should block a user", async () => {
      const { accessToken: token1 } = await createTestUser({ username: "user1" });
      const { user: user2 } = await createTestUser({ username: "user2" });

      const res = await request(app)
        .post("/api/v1/friends/block")
        .set(authHeader(token1))
        .send({ targetId: user2.id });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain("blocked");
    });

    it("should reject blocking without targetId", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/friends/block")
        .set(authHeader(accessToken))
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .post("/api/v1/friends/block")
        .send({ targetId: "some-id" });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
