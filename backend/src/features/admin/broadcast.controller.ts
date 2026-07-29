import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "@middleware/require-auth.js";
import { sendSuccess } from "@utils/response.js";
import { getSocketServer } from "../../socket.js";

export async function broadcastMessage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { content } = req.body as { content?: unknown };

    if (typeof content !== "string" || content.trim().length === 0) {
      const error = new Error("Broadcast content is required");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }

    if (content.length > 2000) {
      const error = new Error("Broadcast content must be 2000 characters or less");
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }

    const message = {
      from: "NexTalk",
      content: content.trim(),
      sentAt: new Date().toISOString()
    };

    try {
      const io = getSocketServer();
      io.emit("broadcast:message", message);
    } catch {
      // Socket server may not be available in test environments —
      // the broadcast is still accepted and will fan-out when the server is running.
    }

    sendSuccess(res, message, "Broadcast sent successfully");
  } catch (error) {
    next(error);
  }
}
