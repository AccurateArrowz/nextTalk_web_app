import { z } from "zod";

export const summarizeConversationSchema = z.object({
  count: z.number().int().positive().max(100).optional()
});

export type SummarizeConversationBody = z.infer<typeof summarizeConversationSchema>;

export const askQuestionSchema = z.object({
  prompt: z.string().min(1).max(4000),
  conversationId: z.string().min(1).optional(),
  count: z.number().int().positive().max(100).optional()
});

export type AskQuestionBody = z.infer<typeof askQuestionSchema>;
