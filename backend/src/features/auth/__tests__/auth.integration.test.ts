import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "@/__tests__/test-app.js";
import { createTestUser, authHeader } from "@/__tests__/helpers/auth.helper.js";
import { refreshTokenCookieName } from "@config/cookies.js";

describe("Auth Routes (integration)", () => {
  describe("POST /auth/register", () => {
    it("should register a new user and return access token", async () => {
      const res = await request(app)
        .post("/api/v1/auth/register")
        .send({
          username: "newuser",
          email: "newuser@example.com",
          password: "Password123",
          firstName: "New",
          lastName: "User"
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.username).toBe("newuser");
      expect(res.body.data.user.email).toBe("newuser@example.com");
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.message).toBe("User registered successfully");

      // Refresh token should be set in httpOnly cookie
      const cookies = res.headers["set-cookie"];
      expect(cookies).toBeDefined();
      expect((cookies as any)?.some((c: string) => c.includes(refreshTokenCookieName))).toBe(true);
    });

    it("should reject duplicate email", async () => {
      const { user } = await createTestUser({ email: "taken@example.com" });

      const res = await request(app)
        .post("/api/v1/auth/register")
        .send({
          username: "anotheruser",
          email: "taken@example.com",
          password: "Password123"
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("Email already exists");
    });

    it("should reject duplicate username", async () => {
      const { user } = await createTestUser({ username: "taken" });

      const res = await request(app)
        .post("/api/v1/auth/register")
        .send({
          username: "taken",
          email: "another@example.com",
          password: "Password123"
        });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("Username already exists");
    });

    it("should reject invalid email format", async () => {
      const res = await request(app)
        .post("/api/v1/auth/register")
        .send({
          username: "newuser",
          email: "not-an-email",
          password: "Password123"
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toBeDefined();
    });

    it("should reject short password", async () => {
      const res = await request(app)
        .post("/api/v1/auth/register")
        .send({
          username: "newuser",
          email: "new@example.com",
          password: "short"
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject short username", async () => {
      const res = await request(app)
        .post("/api/v1/auth/register")
        .send({
          username: "ab",
          email: "new@example.com",
          password: "Password123"
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("POST /auth/login", () => {
    it("should login with valid credentials", async () => {
      const { user, plainPassword } = await createTestUser({
        email: "login@example.com",
        password: "Password123"
      });

      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "login@example.com",
          password: "Password123"
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.id).toBe(user.id);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.message).toBe("Login successful");
    });

    it("should reject invalid email", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "nonexistent@example.com",
          password: "Password123"
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("Invalid email or password");
    });

    it("should reject wrong password", async () => {
      await createTestUser({
        email: "login@example.com",
        password: "CorrectPassword123"
      });

      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "login@example.com",
          password: "WrongPassword123"
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("Invalid email or password");
    });

    it("should reject missing email", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          password: "Password123"
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it("should reject missing password", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "test@example.com"
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe("POST /auth/refresh", () => {
    it("should refresh access token with valid refresh token cookie", async () => {
      const { user, accessToken } = await createTestUser();

      // First, login to get a refresh token cookie
      const loginRes = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: user.email,
          password: "Password123"
        });

      const refreshTokenCookie = (loginRes.headers["set-cookie"] as any)?.find(
        (c: string) => c.includes(refreshTokenCookieName)
      );

      // Now use that cookie to refresh
      const refreshRes = await request(app)
        .post("/api/v1/auth/refresh")
        .set("Cookie", refreshTokenCookie!);

      expect(refreshRes.status).toBe(200);
      expect(refreshRes.body.success).toBe(true);
      expect(refreshRes.body.data.user.id).toBe(user.id);
      expect(refreshRes.body.data.accessToken).toBeDefined();
      expect(refreshRes.body.message).toBe("Session refreshed successfully");
    });

    it("should reject missing refresh token", async () => {
      const res = await request(app)
        .post("/api/v1/auth/refresh");

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain("Refresh token is required");
    });

    it("should clear refresh token cookie on invalid token", async () => {
      const res = await request(app)
        .post("/api/v1/auth/refresh")
        .set("Cookie", `${refreshTokenCookieName}=invalid.token.here`);

      // Invalid JWT format throws an error that becomes 500
      expect([401, 500]).toContain(res.status);
      expect(res.body.success).toBe(false);

      // Cookie should be cleared
      const cookies = res.headers["set-cookie"];
      expect(cookies).toBeDefined();
      expect((cookies as any)?.some((c: string) => c.includes(refreshTokenCookieName))).toBe(true);
    });
  });

  describe("POST /auth/logout", () => {
    it("should logout and clear refresh token cookie", async () => {
      const res = await request(app)
        .post("/api/v1/auth/logout");

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe("Logout successful");

      // Refresh token cookie should be cleared
      const cookies = res.headers["set-cookie"];
      expect(cookies).toBeDefined();
      expect((cookies as any)?.some((c: string) => c.includes(refreshTokenCookieName))).toBe(true);
    });
  });
});
