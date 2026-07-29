import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { Types } from "mongoose";
import { jwtConfig } from "@config/jwt.js";
import { UserModel } from "@features/users/user.model.js";
import type { TokenPayload } from "@features/auth/auth.types.js";

export interface TestUserOptions {
  username?: string;
  email?: string;
  password?: string;
  role?: "user" | "platformAdmin";
  firstName?: string | null;
  lastName?: string | null;
  allowMessageFromNonFriends?: boolean;
}

let userCounter = 0;

/**
 * Creates a real user document directly against the test database (bypassing
 * the HTTP registration flow, which most tests don't need to exercise) and
 * returns it alongside a valid access token, so integration tests can hit
 * `requireAuth`-protected routes immediately.
 */
export async function createTestUser(options: TestUserOptions = {}) {
  userCounter += 1;
  const suffix = `${Date.now()}_${userCounter}`;

  const plainPassword = options.password ?? "Password123";
  const hashedPassword = await bcrypt.hash(plainPassword, 4); // low cost factor — speeds up tests

  const user = await UserModel.create({
    username: options.username ?? `user_${suffix}`,
    email: options.email ?? `user_${suffix}@example.com`,
    password: hashedPassword,
    role: options.role ?? "user",
    firstName: options.firstName ?? "Test",
    lastName: options.lastName ?? "User",
    allowMessageFromNonFriends: options.allowMessageFromNonFriends ?? true
  });

  const accessToken = signAccessToken(user.id, user.email);

  return { user, accessToken, plainPassword };
}

export function signAccessToken(userId: string, email: string) {
  return jwt.sign(
    { sub: userId, email, kind: "access" } satisfies TokenPayload,
    jwtConfig.accessSecret,
    { expiresIn: jwtConfig.accessTokenExpiresIn }
  );
}

export function authHeader(token: string) {
  return { Authorization: `Bearer ${token}` };
}

/**
 * Generate a valid MongoDB ObjectId that doesn't exist in the database.
 * Useful for testing error cases where an ID is invalid/not-found.
 */
export function generateNonExistentId(): string {
  return new Types.ObjectId().toString();
}
