import type { Request, Response } from "express";
import { sendSuccess } from "@utils/response.js";

export function getHealth(_req: Request, res: Response) {
  sendSuccess(res, {
    status: "success",
    service: "nexttalk-backend",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
}
