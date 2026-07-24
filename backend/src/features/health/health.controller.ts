import type { Request, Response } from "express";
import { healthService } from "@features/health/health.service.js";
import { sendSuccess } from "@utils/response.js";

export function getHealth(_req: Request, res: Response) {
  const payload = healthService.getStatus();

  sendSuccess(res, payload);
}
