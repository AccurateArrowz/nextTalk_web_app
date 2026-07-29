import { describe, it, expect, beforeEach, vi } from "vitest";
import bcrypt from "bcryptjs";
import { userService } from "@features/users/user.service.js";
import { userRepository } from "@features/users/user.repository.js";

vi.mock("@features/users/user.repository.js");

describe("UserService (unit)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getMe", () => {
    it("should return user by id", async () => {
      const mockUser = {
        id: "user-123",
        username: "testuser",
        email: "test@example.com"
      };

      vi.mocked(userRepository.findById).mockResolvedValueOnce(mockUser as any);

      const result = await userService.getMe("user-123");

      expect(result).toEqual(mockUser);
      expect(userRepository.findById).toHaveBeenCalledWith("user-123");
    });

    it("should throw 404 if user not found", async () => {
      vi.mocked(userRepository.findById).mockResolvedValueOnce(null);

      await expect(userService.getMe("nonexistent")).rejects.toMatchObject({
        message: "User not found",
        statusCode: 404
      });
    });
  });

  describe("updateMe", () => {
    it("should update user profile", async () => {
      const mockUser = {
        id: "user-123",
        username: "testuser",
        email: "test@example.com"
      };

      const updatedUser = {
        ...mockUser,
        firstName: "Updated",
        lastName: "Name"
      };

      vi.mocked(userRepository.findById).mockResolvedValueOnce(mockUser as any);
      vi.mocked(userRepository.updateById).mockResolvedValueOnce(updatedUser as any);

      const result = await userService.updateMe("user-123", {
        firstName: "Updated",
        lastName: "Name"
      });

      expect(result).toEqual(updatedUser);
    });

    it("should throw 404 if user not found on update", async () => {
      vi.mocked(userRepository.findById).mockResolvedValueOnce(null);

      await expect(
        userService.updateMe("nonexistent", { firstName: "New" })
      ).rejects.toMatchObject({
        message: "User not found",
        statusCode: 404
      });
    });

    it("should throw 409 if email already exists", async () => {
      const mockUser = { id: "user-123", email: "test@example.com" };
      const existingUser = { id: "user-456", email: "taken@example.com" };

      vi.mocked(userRepository.findById).mockResolvedValueOnce(mockUser as any);
      vi.mocked(userRepository.findByEmail).mockResolvedValueOnce(existingUser as any);

      await expect(
        userService.updateMe("user-123", { email: "taken@example.com" })
      ).rejects.toMatchObject({
        message: "Email already exists",
        statusCode: 409
      });
    });

    it("should allow updating to same email", async () => {
      const mockUser = { id: "user-123", email: "test@example.com" };
      const updatedUser = { ...mockUser, firstName: "Updated" };

      vi.mocked(userRepository.findById).mockResolvedValueOnce(mockUser as any);
      vi.mocked(userRepository.findByEmail).mockResolvedValueOnce(mockUser as any);
      vi.mocked(userRepository.updateById).mockResolvedValueOnce(updatedUser as any);

      const result = await userService.updateMe("user-123", {
        email: "test@example.com",
        firstName: "Updated"
      });

      expect(result).toEqual(updatedUser);
    });
  });

  describe("updatePassword", () => {
    it("should update password with correct current password", async () => {
      const hashedPassword = await bcrypt.hash("OldPassword123", 4);
      const mockUser = {
        id: "user-123",
        password: hashedPassword,
        save: vi.fn()
      };

      vi.mocked(userRepository.findById).mockReturnValueOnce({
        select: vi.fn().mockResolvedValueOnce(mockUser)
      } as any);

      await userService.updatePassword("user-123", {
        currentPassword: "OldPassword123",
        newPassword: "NewPassword123"
      });

      expect(mockUser.save).toHaveBeenCalled();
    });

    it("should throw 400 if current password is wrong", async () => {
      const hashedPassword = await bcrypt.hash("CorrectPassword123", 4);
      const mockUser = {
        id: "user-123",
        password: hashedPassword
      };

      vi.mocked(userRepository.findById).mockReturnValueOnce({
        select: vi.fn().mockResolvedValueOnce(mockUser)
      } as any);

      await expect(
        userService.updatePassword("user-123", {
          currentPassword: "WrongPassword123",
          newPassword: "NewPassword123"
        })
      ).rejects.toMatchObject({
        message: "Invalid current password",
        statusCode: 400
      });
    });

    it("should throw 400 if new password is too short", async () => {
      const hashedPassword = await bcrypt.hash("OldPassword123", 4);
      const mockUser = {
        id: "user-123",
        password: hashedPassword
      };

      vi.mocked(userRepository.findById).mockReturnValueOnce({
        select: vi.fn().mockResolvedValueOnce(mockUser)
      } as any);

      await expect(
        userService.updatePassword("user-123", {
          currentPassword: "OldPassword123",
          newPassword: "short"
        })
      ).rejects.toMatchObject({
        message: "New password must be at least 8 characters",
        statusCode: 400
      });
    });

    it("should throw 400 if new password lacks uppercase", async () => {
      const hashedPassword = await bcrypt.hash("OldPassword123", 4);
      const mockUser = {
        id: "user-123",
        password: hashedPassword
      };

      vi.mocked(userRepository.findById).mockReturnValueOnce({
        select: vi.fn().mockResolvedValueOnce(mockUser)
      } as any);

      await expect(
        userService.updatePassword("user-123", {
          currentPassword: "OldPassword123",
          newPassword: "newpassword123"
        })
      ).rejects.toMatchObject({
        message: "New password must include one uppercase letter",
        statusCode: 400
      });
    });

    it("should throw 400 if new password lacks number", async () => {
      const hashedPassword = await bcrypt.hash("OldPassword123", 4);
      const mockUser = {
        id: "user-123",
        password: hashedPassword
      };

      vi.mocked(userRepository.findById).mockReturnValueOnce({
        select: vi.fn().mockResolvedValueOnce(mockUser)
      } as any);

      await expect(
        userService.updatePassword("user-123", {
          currentPassword: "OldPassword123",
          newPassword: "NewPassword"
        })
      ).rejects.toMatchObject({
        message: "New password must include one number",
        statusCode: 400
      });
    });

    it("should throw 404 if user not found", async () => {
      vi.mocked(userRepository.findById).mockReturnValueOnce({
        select: vi.fn().mockResolvedValueOnce(null)
      } as any);

      await expect(
        userService.updatePassword("nonexistent", {
          currentPassword: "OldPassword123",
          newPassword: "NewPassword123"
        })
      ).rejects.toMatchObject({
        message: "User not found",
        statusCode: 404
      });
    });
  });

  describe("listUsers", () => {
    it("should list users with pagination", async () => {
      const mockUsers = [
        { id: "user-1", username: "user1" },
        { id: "user-2", username: "user2" }
      ];

      vi.mocked(userRepository.findList).mockReturnValueOnce({
        sort: vi.fn().mockReturnValueOnce({
          skip: vi.fn().mockReturnValueOnce({
            limit: vi.fn().mockResolvedValueOnce(mockUsers)
          })
        })
      } as any);

      vi.mocked(userRepository.countDocuments).mockResolvedValueOnce(2);

      const result = await userService.listUsers({ page: 1, limit: 10 });

      expect(result.data).toEqual(mockUsers);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(10);
      expect(result.pagination.total).toBe(2);
    });

    it("should search users by username", async () => {
      const mockUsers = [{ id: "user-1", username: "john" }];

      vi.mocked(userRepository.findList).mockReturnValueOnce({
        sort: vi.fn().mockReturnValueOnce({
          skip: vi.fn().mockReturnValueOnce({
            limit: vi.fn().mockResolvedValueOnce(mockUsers)
          })
        })
      } as any);

      vi.mocked(userRepository.countDocuments).mockResolvedValueOnce(1);

      const result = await userService.listUsers({ page: 1, limit: 10, search: "john" });

      expect(result.data).toEqual(mockUsers);
      expect(userRepository.findList).toHaveBeenCalledWith(
        expect.objectContaining({
          $or: expect.any(Array)
        })
      );
    });
  });

  describe("deleteUser", () => {
    it("should delete user by id", async () => {
      const mockUser = { id: "user-123" };

      vi.mocked(userRepository.deleteById).mockResolvedValueOnce(mockUser as any);

      await userService.deleteUser("user-123");

      expect(userRepository.deleteById).toHaveBeenCalledWith("user-123");
    });

    it("should throw 404 if user not found", async () => {
      vi.mocked(userRepository.deleteById).mockResolvedValueOnce(null);

      await expect(userService.deleteUser("nonexistent")).rejects.toMatchObject({
        message: "User not found",
        statusCode: 404
      });
    });
  });
});
