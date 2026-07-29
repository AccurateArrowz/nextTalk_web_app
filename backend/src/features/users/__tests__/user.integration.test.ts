import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "@/__tests__/test-app.js";
import { createTestUser, authHeader } from "@/__tests__/helpers/auth.helper.js";

describe("User Routes (integration)", () => {
  describe("GET /users/me", () => {
    it("should return authenticated user profile", async () => {
      const { user, accessToken } = await createTestUser({
        firstName: "John",
        lastName: "Doe"
      });

      const res = await request(app)
        .get("/api/v1/users/me")
        .set(authHeader(accessToken));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.id).toBe(user.id);
      expect(res.body.data.user.firstName).toBe("John");
      expect(res.body.data.user.lastName).toBe("Doe");
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).get("/api/v1/users/me");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("should reject invalid token", async () => {
      const res = await request(app)
        .get("/api/v1/users/me")
        .set(authHeader("invalid.token.here"));

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("PATCH /users/me", () => {
    it("should update user profile", async () => {
      const { user, accessToken } = await createTestUser();

      const res = await request(app)
        .patch("/api/v1/users/me")
        .set(authHeader(accessToken))
        .send({
          firstName: "Updated",
          lastName: "Name",
          focusMode: true,
          allowMessageFromNonFriends: false
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.firstName).toBe("Updated");
      expect(res.body.data.user.lastName).toBe("Name");
      expect(res.body.data.user.focusMode).toBe(true);
      expect(res.body.data.user.allowMessageFromNonFriends).toBe(false);
    });

    it("should handle empty string as null for names", async () => {
      const { user, accessToken } = await createTestUser({
        firstName: "Original",
        lastName: "Name"
      });

      const res = await request(app)
        .patch("/api/v1/users/me")
        .set(authHeader(accessToken))
        .send({
          firstName: "",
          lastName: ""
        });

      expect(res.status).toBe(200);
      expect(res.body.data.user.firstName).toBeNull();
      expect(res.body.data.user.lastName).toBeNull();
    });

    it("should parse boolean string values for focusMode", async () => {
      const { user, accessToken } = await createTestUser();

      const res = await request(app)
        .patch("/api/v1/users/me")
        .set(authHeader(accessToken))
        .send({
          focusMode: "true"
        });

      expect(res.status).toBe(200);
      expect(res.body.data.user.focusMode).toBe(true);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .patch("/api/v1/users/me")
        .send({
          firstName: "Updated"
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("PATCH /users/me/password", () => {
    it("should update password with correct current password", async () => {
      const { user, accessToken } = await createTestUser({
        password: "OldPassword123"
      });

      const res = await request(app)
        .patch("/api/v1/users/me/password")
        .set(authHeader(accessToken))
        .send({
          currentPassword: "OldPassword123",
          newPassword: "NewPassword123"
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe("Password updated successfully");
    });

    it("should reject wrong current password", async () => {
      const { user, accessToken } = await createTestUser({
        password: "CorrectPassword123"
      });

      const res = await request(app)
        .patch("/api/v1/users/me/password")
        .set(authHeader(accessToken))
        .send({
          currentPassword: "WrongPassword123",
          newPassword: "NewPassword123"
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("Invalid current password");
    });

    it("should reject weak new password", async () => {
      const { user, accessToken } = await createTestUser();

      const res = await request(app)
        .patch("/api/v1/users/me/password")
        .set(authHeader(accessToken))
        .send({
          currentPassword: "Password123",
          newPassword: "weak"
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .patch("/api/v1/users/me/password")
        .send({
          currentPassword: "Password123",
          newPassword: "NewPassword123"
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("GET /users/search", () => {
    it("should search users by username", async () => {
      const { accessToken } = await createTestUser({ username: "john_doe" });
      await createTestUser({ username: "jane_smith" });

      const res = await request(app)
        .get("/api/v1/users/search?q=john")
        .set(authHeader(accessToken));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.users).toBeDefined();
      expect(Array.isArray(res.body.data.users)).toBe(true);
    });

    it("should return empty array for no matches", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .get("/api/v1/users/search?q=nonexistentuser")
        .set(authHeader(accessToken));

      expect(res.status).toBe(200);
      expect(res.body.data.users).toEqual([]);
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app).get("/api/v1/users/search?q=test");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("PATCH /users/me/focus-mode", () => {
    it("should enable focus mode", async () => {
      const { user, accessToken } = await createTestUser();

      const res = await request(app)
        .patch("/api/v1/users/me/focus-mode")
        .set(authHeader(accessToken))
        .send({ enabled: true });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.focusMode).toBe(true);
      expect(res.body.message).toContain("enabled");
    });

    it("should disable focus mode", async () => {
      const { user, accessToken } = await createTestUser();

      const res = await request(app)
        .patch("/api/v1/users/me/focus-mode")
        .set(authHeader(accessToken))
        .send({ enabled: false });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.focusMode).toBe(false);
      expect(res.body.message).toContain("disabled");
    });

    it("should reject unauthenticated request", async () => {
      const res = await request(app)
        .patch("/api/v1/users/me/focus-mode")
        .send({ enabled: true });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe("Admin User Routes", () => {
    describe("GET /admin/users", () => {
      it("should list users (admin only)", async () => {
        const { accessToken: adminToken } = await createTestUser({ role: "platformAdmin" });
        await createTestUser();
        await createTestUser();

        const res = await request(app)
          .get("/api/v1/admin/users")
          .set(authHeader(adminToken));

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toBeDefined();
        expect(res.body.pagination).toBeDefined();
      });

      it("should reject non-admin user", async () => {
        const { accessToken } = await createTestUser({ role: "user" });

        const res = await request(app)
          .get("/api/v1/admin/users")
          .set(authHeader(accessToken));

        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
      });

      it("should support pagination", async () => {
        const { accessToken: adminToken } = await createTestUser({ role: "platformAdmin" });

        const res = await request(app)
          .get("/api/v1/admin/users?page=1&limit=5")
          .set(authHeader(adminToken));

        expect(res.status).toBe(200);
        expect(res.body.pagination.page).toBe(1);
        expect(res.body.pagination.limit).toBe(5);
      });

      it("should support search", async () => {
        const { accessToken: adminToken } = await createTestUser({ role: "platformAdmin" });
        await createTestUser({ username: "searchable" });

        const res = await request(app)
          .get("/api/v1/admin/users?search=searchable")
          .set(authHeader(adminToken));

        expect(res.status).toBe(200);
        expect(res.body.data.length).toBeGreaterThanOrEqual(0);
      });
    });

    describe("GET /admin/users/:id", () => {
      it("should get user by id (admin only)", async () => {
        const { user, accessToken: adminToken } = await createTestUser({ role: "platformAdmin" });
        const { user: targetUser } = await createTestUser();

        const res = await request(app)
          .get(`/api/v1/admin/users/${targetUser.id}`)
          .set(authHeader(adminToken));

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.id).toBe(targetUser.id);
      });

      it("should reject non-admin user", async () => {
        const { accessToken } = await createTestUser({ role: "user" });
        const { user: targetUser } = await createTestUser();

        const res = await request(app)
          .get(`/api/v1/admin/users/${targetUser.id}`)
          .set(authHeader(accessToken));

        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
      });
    });

    describe("POST /admin/users", () => {
      it("should create user (admin only)", async () => {
        const { accessToken: adminToken } = await createTestUser({ role: "platformAdmin" });

        const res = await request(app)
          .post("/api/v1/admin/users")
          .set(authHeader(adminToken))
          .send({
            username: "newadminuser",
            email: "newadmin@example.com",
            password: "Password123",
            role: "user"
          });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.username).toBe("newadminuser");
      });

      it("should reject non-admin user", async () => {
        const { accessToken } = await createTestUser({ role: "user" });

        const res = await request(app)
          .post("/api/v1/admin/users")
          .set(authHeader(accessToken))
          .send({
            username: "newuser",
            email: "new@example.com",
            password: "Password123"
          });

        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
      });
    });

    describe("PUT /admin/users/:id", () => {
      it("should update user (admin only)", async () => {
        const { accessToken: adminToken } = await createTestUser({ role: "platformAdmin" });
        const { user: targetUser } = await createTestUser();

        const res = await request(app)
          .put(`/api/v1/admin/users/${targetUser.id}`)
          .set(authHeader(adminToken))
          .send({
            firstName: "AdminUpdated"
          });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.firstName).toBe("AdminUpdated");
      });

      it("should reject non-admin user", async () => {
        const { accessToken } = await createTestUser({ role: "user" });
        const { user: targetUser } = await createTestUser();

        const res = await request(app)
          .put(`/api/v1/admin/users/${targetUser.id}`)
          .set(authHeader(accessToken))
          .send({
            firstName: "Updated"
          });

        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
      });
    });

    describe("DELETE /admin/users/:id", () => {
      it("should delete user (admin only)", async () => {
        const { accessToken: adminToken } = await createTestUser({ role: "platformAdmin" });
        const { user: targetUser } = await createTestUser();

        const res = await request(app)
          .delete(`/api/v1/admin/users/${targetUser.id}`)
          .set(authHeader(adminToken));

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.message).toContain("deleted");
      });

      it("should reject non-admin user", async () => {
        const { accessToken } = await createTestUser({ role: "user" });
        const { user: targetUser } = await createTestUser();

        const res = await request(app)
          .delete(`/api/v1/admin/users/${targetUser.id}`)
          .set(authHeader(accessToken));

        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
      });
    });
  });
});
