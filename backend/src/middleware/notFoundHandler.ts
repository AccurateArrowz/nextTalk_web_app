import type { Request, Response, NextFunction } from "express";
import { sendError } from "@utils/response.js";

export function notFoundHandler(_req: Request, res: Response, _next: NextFunction) {
  sendError(res, "Route not found", 404);
}
