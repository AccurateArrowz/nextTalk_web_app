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

/** DELETE /conversations/:id/messages/:messageId?scope=me|everyone — soft delete a message */
export async function softDeleteMessage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const scopeParam = getParamValue(req.query.scope as string | string[] | undefined) ?? "me";

    if (scopeParam !== "me" && scopeParam !== "everyone") {
      sendError(res, "scope must be 'me' or 'everyone'", 400);
      return;
    }

    const scope = scopeParam as "me" | "everyone";

    await messageService.softDeleteMessage(
      req.userId as string,
      getParamValue(req.params.messageId) as string,
      scope
    );

    sendSuccess(
      res,
      null,
      scope === "me" ? "Message deleted for you" : "Message deleted for everyone"
    );
  } catch (error) {
    next(error);
  }
}

/** POST /conversations/:id/messages/:messageId/reactions — add a reaction */
export async function addReaction(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { emoji } = req.body as { emoji?: string };

    if (!emoji || emoji.trim() === "") {
      sendError(res, "emoji is required", 400);
      return;
    }

    const message = await messageService.addReaction(
      req.userId as string,
      getParamValue(req.params.messageId) as string,
      emoji.trim()
    );

    sendSuccess(res, { message }, "Reaction added");
  } catch (error) {
    next(error);
  }
}

/** DELETE /conversations/:id/messages/:messageId/reactions — remove the current user's reaction */
export async function removeReaction(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const message = await messageService.removeReaction(
      req.userId as string,
      getParamValue(req.params.messageId) as string
    );

    sendSuccess(res, { message }, "Reaction removed");
  } catch (error) {
    next(error);
  }
}
