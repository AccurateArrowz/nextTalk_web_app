import type { NextFunction, Response } from "express";
import { pipeTextStreamToResponse } from "ai";
import type { AuthenticatedRequest } from "@middleware/require-auth.js";
import { aiService } from "@features/ai/ai.service.js";
import type { AskQuestionBody, SummarizeConversationBody } from "@nexttalk/shared";

function getParamValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** POST /ai/conversations/:id/summarize — streams a summary of the conversation's recent messages */
export async function summarizeConversation(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { count } = req.body as SummarizeConversationBody;

    const result = await aiService.summarizeConversation(req.userId as string, {
      conversationId: getParamValue(req.params.id) as string,
      count
    });

    pipeTextStreamToResponse({ response: res, stream: result.textStream });
  } catch (error) {
    next(error);
  }
}

/** POST /ai/ask — streams an answer to a free-form question, optionally scoped to a conversation */
export async function askQuestion(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { prompt, conversationId, count } = req.body as AskQuestionBody;

    const result = await aiService.askQuestion(req.userId as string, {
      prompt,
      conversationId,
      count
    });

    pipeTextStreamToResponse({ response: res, stream: result.textStream });
  } catch (error) {
    next(error);
  }
}
