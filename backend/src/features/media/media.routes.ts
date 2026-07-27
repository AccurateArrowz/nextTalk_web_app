import { Router } from "express";
import { requireAuth } from "@middleware/require-auth.js";
import { validateBody } from "@middleware/validate-request.js";
import { createUploadUrl } from "@features/media/media.controller.js";
import { createUploadUrlSchema } from "@nexttalk/shared";

export const mediaRouter = Router();

mediaRouter.use(requireAuth);

mediaRouter.post("/upload-url", validateBody(createUploadUrlSchema), createUploadUrl);
