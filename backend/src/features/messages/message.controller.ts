import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "@middleware/require-auth.js";
import { messageService } from "@features/messages/message.service.js";
import { sendError, sendSuccess } from "@utils/response.js";

function getParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** POST /conversations/:id/messages — send a message */
export async function sendMessage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { content, type, media } = req.body as {
      content?: string;
      type?: "text" | "image" | "video" | "audio" | "file";
      media?: {
        url: string;
        mimeType: string;
        sizeBytes: number;
        durationSeconds?: number;
        width?: number;
        height?: number;
        thumbnailUrl?: string;
        altText?: string;
      };
    };

    const messageType = type ?? "text";

    // Validation: text messages require content; media messages require media
    if (messageType === "text" && (!content || content.trim() === "")) {
      sendError(res, "Text messages require content", 400);
      return;
    }
    if (messageType !== "text" && !media?.url) {
      sendError(res, `${messageType} messages require media with url`, 400);
      return;
    }

    const message = await messageService.sendMessage(req.userId as string, {
      conversationId: getParamValue(req.params.id) as string,
      content: messageType === "text" ? content?.trim() : content?.trim(),
      type: messageType,
      media: media
    });

    sendSuccess(res, { message }, "Message sent", 201);
  } catch (error) {
    next(error);
  }
}

/** GET /conversations/:id/messages/:messageId/media-url — signed read URL for a message's attachment */
export async function getMessageMediaUrl(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const result = await messageService.getMediaReadUrl(
      req.userId as string,
      getParamValue(req.params.messageId) as string
    );
    sendSuccess(res, result, "Media URL created");
  } catch (error) {
    next(error);
  }
}

/** PATCH /conversations/:id/messages/:messageId/read — mark as read */
export async function markMessageRead(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    await messageService.markAsRead(
      req.userId as string,
      getParamValue(req.params.messageId) as string
    );
    sendSuccess(res, null, "Message marked as read");
  } catch (error) {
    next(error);
  }
}
