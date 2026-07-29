import { describe, it, expect, beforeEach, vi } from "vitest";
import bcrypt from "bcryptjs";
import { authService } from "@features/auth/auth.service.js";
import { userRepository } from "@features/users/user.repository.js";

vi.mock("@features/users/user.repository.js");

describe("AuthService (unit)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("register", () => {
    it("should hash password and create user with valid input", async () => {
      const mockUser = {
        id: "user-123",
        username: "testuser",
        email: "test@example.com",
        role: "user",
        firstName: null,
        lastName: null,
        avatarUrl: null,
        status: { state: "offline", lastSeenAt: new Date() }
      };

      vi.mocked(userRepository.findByEmail).mockResolvedValueOnce(null);
      vi.mocked(userRepository.findByUsername).mockResolvedValueOnce(null);
      vi.mocked(userRepository.create).mockResolvedValueOnce(mockUser as any);

      const result = await authService.register({
        username: "testuser",
        email: "test@example.com",
        password: "Password123"
      });

      expect(result.user.id).toBe("user-123");
      expect(result.user.username).toBe("testuser");
      expect(result.accessToken).toBeDefined();
      expect(result.message).toBe("User registered successfully");
    });

    it("should throw 409 if email already exists", async () => {
      vi.mocked(userRepository.findByEmail).mockResolvedValueOnce({ id: "existing" } as any);

      await expect(
        authService.register({
          username: "newuser",
          email: "existing@example.com",
          password: "Password123"
        })
      ).rejects.toMatchObject({
        message: "Email already exists",
        statusCode: 409
      });
    });

    it("should throw 409 if username already exists", async () => {
      vi.mocked(userRepository.findByEmail).mockResolvedValueOnce(null);
      vi.mocked(userRepository.findByUsername).mockResolvedValueOnce({ id: "existing" } as any);

      await expect(
        authService.register({
          username: "existinguser",
          email: "new@example.com",
          password: "Password123"
        })
      ).rejects.toMatchObject({
        message: "Username already exists",
        statusCode: 409
      });
    });
  });

  describe("login", () => {
    it("should return user and token on valid credentials", async () => {
      const hashedPassword = await bcrypt.hash("Password123", 4);
      const mockUser = {
        id: "user-123",
        username: "testuser",
        email: "test@example.com",
        password: hashedPassword,
        role: "user",
        firstName: null,
        lastName: null,
        avatarUrl: null,
        status: { state: "offline", lastSeenAt: new Date() }
      };

      vi.mocked(userRepository.findByEmail).mockReturnValueOnce({
        select: vi.fn().mockResolvedValueOnce(mockUser)
      } as any);

      const result = await authService.login({
        email: "test@example.com",
        password: "Password123"
      });

      expect(result.user.id).toBe("user-123");
      expect(result.accessToken).toBeDefined();
      expect(result.message).toBe("Login successful");
    });

    it("should throw 400 if email or password missing", async () => {
      await expect(
        authService.login({ email: "", password: "Password123" })
      ).rejects.toMatchObject({
        message: "Email and password are required",
        statusCode: 400
      });
    });

    it("should throw 401 if user not found", async () => {
      vi.mocked(userRepository.findByEmail).mockReturnValueOnce({
        select: vi.fn().mockResolvedValueOnce(null)
      } as any);

      await expect(
        authService.login({
          email: "nonexistent@example.com",
          password: "Password123"
        })
      ).rejects.toMatchObject({
        message: "Invalid email or password",
        statusCode: 401
      });
    });

    it("should throw 401 if password is invalid", async () => {
      const hashedPassword = await bcrypt.hash("CorrectPassword123", 4);
      const mockUser = {
        id: "user-123",
        password: hashedPassword
      };

      vi.mocked(userRepository.findByEmail).mockReturnValueOnce({
        select: vi.fn().mockResolvedValueOnce(mockUser)
      } as any);

      await expect(
        authService.login({
          email: "test@example.com",
          password: "WrongPassword123"
        })
      ).rejects.toMatchObject({
        message: "Invalid email or password",
        statusCode: 401
      });
    });
  });

  describe("refreshFromToken", () => {
    it("should return new access token for valid refresh token", async () => {
      const mockUser = {
        id: "user-123",
        username: "testuser",
        email: "test@example.com",
        role: "user",
        firstName: null,
        lastName: null,
        avatarUrl: null,
        status: { state: "offline", lastSeenAt: new Date() }
      };

      // Create a valid refresh token
      const refreshToken = authService.generateRefreshToken("user-123", "test@example.com");

      vi.mocked(userRepository.findById).mockResolvedValueOnce(mockUser as any);

      const result = await authService.refreshFromToken(refreshToken);

      expect(result.user.id).toBe("user-123");
      expect(result.accessToken).toBeDefined();
      expect(result.message).toBe("Session refreshed successfully");
    });

    it("should throw 401 if refresh token is invalid", async () => {
      await expect(
        authService.refreshFromToken("invalid.token.here")
      ).rejects.toThrow();
    });

    it("should throw 401 if user not found", async () => {
      const refreshToken = authService.generateRefreshToken("user-123", "test@example.com");
      vi.mocked(userRepository.findById).mockResolvedValueOnce(null);

      await expect(
        authService.refreshFromToken(refreshToken)
      ).rejects.toMatchObject({
        message: "Invalid refresh token",
        statusCode: 401
      });
    });
  });

  describe("token generation", () => {
    it("should generate valid refresh token", () => {
      const token = authService.generateRefreshToken("user-123", "test@example.com");
      expect(token).toBeDefined();
      expect(typeof token).toBe("string");
    });
  });
});
