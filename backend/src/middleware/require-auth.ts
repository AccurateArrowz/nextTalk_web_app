import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "@features/auth/auth-token.helper.js";

export type AuthenticatedRequest = Request & {
  userId?: string;
  authUserRole?: "user" | "platformAdmin";
  file?: Express.Multer.File;
};

export async function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice("Bearer ".length)
    : undefined;

  if (!token) {
    const error = new Error("Authentication required");
    (error as Error & { statusCode?: number }).statusCode = 401;
    next(error);
    return;
  }

  try {
    const authedUser = await verifyAccessToken(token);
    req.userId = authedUser.userId;
    req.authUserRole = authedUser.userRole;
    next();
  } catch {
    const error = new Error("Invalid or expired token");
    (error as Error & { statusCode?: number }).statusCode = 401;
    next(error);
  }
}

export function requireAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  if (req.authUserRole !== "platformAdmin") {
    const error = new Error("Admin access required");
    (error as Error & { statusCode?: number }).statusCode = 403;
    next(error);
    return;
  }

  next();
}
