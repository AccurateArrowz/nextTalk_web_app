import jwt from "jsonwebtoken";
import { jwtConfig } from "@config/jwt.js";
import { userRepository } from "@features/users/user.repository.js";
import { TokenPayload } from "@features/auth/auth.types.js";

export type AuthenticatedUser = {
  userId: string;
  userRole: "user" | "platformAdmin";
};

export async function verifyAccessToken(token: string): Promise<AuthenticatedUser> {
  const payload = jwt.verify(token, jwtConfig.accessSecret) as TokenPayload;

  if (payload.kind !== "access" || !payload.sub) {
    throw new Error("Invalid token");
  }

  const user = await userRepository.findById(payload.sub);

  if (!user) {
    throw new Error("Invalid token");
  }

  if (user.isActive === false) {
    throw new Error("User is banned");
  }

  return {
    userId: payload.sub,
    userRole: user.role ?? "user"
  };
}
