import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "@middleware/require-auth.js";
import { mediaService } from "@features/media/media.service.js";
import { sendSuccess } from "@utils/response.js";
import type { CreateUploadUrlBody } from "@nexttalk/shared";

/** POST /media/upload-url — get a short-lived signed URL to upload a file directly to storage */
export async function createUploadUrl(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const input = req.body as CreateUploadUrlBody;
    const result = await mediaService.createUploadUrl(req.userId as string, input);
    sendSuccess(res, result, "Upload URL created", 201);
  } catch (error) {
    next(error);
  }
}
