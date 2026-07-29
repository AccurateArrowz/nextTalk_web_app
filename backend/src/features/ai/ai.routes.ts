import { Router } from "express";
import { requireAuth } from "@middleware/require-auth.js";
import { validateBody } from "@middleware/validate-request.js";
import { aiRateLimit } from "@middleware/ai-rate-limit.js";
import { askQuestionSchema, summarizeConversationSchema } from "@nexttalk/shared";
import { askQuestion, summarizeConversation } from "@features/ai/ai.controller.js";

export const aiRouter = Router();

// All AI routes require auth and are rate-limited to bound provider cost/abuse.
aiRouter.use(requireAuth, aiRateLimit);

aiRouter.post(
  "/conversations/:id/summarize",
  validateBody(summarizeConversationSchema),
  summarizeConversation
);
aiRouter.post("/ask", validateBody(askQuestionSchema), askQuestion);
