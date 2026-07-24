import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { sendError, sendValidationError } from "@utils/response.js";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    sendValidationError(
      res,
      err.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
    );
    return;
  }

  const statusCode =
    typeof err === "object" && err !== null && "statusCode" in err
      ? Number((err as { statusCode?: number }).statusCode) || 500
      : 500;

  const message =
    err instanceof Error ? err.message : "Internal server error";

  sendError(res, message, statusCode);
}
