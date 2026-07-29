import { streamText } from "ai";
import { getAiModel, aiConfig } from "@config/ai.js";
import { conversationService } from "@features/conversations/conversation.service.js";
import { userRepository } from "@features/users/user.repository.js";
import type { AiTextStream, AskQuestionInput, SummarizeConversationInput, TranscriptLine } from "@features/ai/ai.types.js";
import type { Message } from "@features/messages/message.types.js";

const SUMMARIZE_SYSTEM_PROMPT =
  "You are a helpful assistant that summarizes chat conversations. " +
  "Write a short, neutral summary (a few sentences or bullet points) covering the " +
  "main topics discussed, any decisions made, and outstanding questions or action " +
  "items. Do not invent information that isn't in the transcript.";

const ASK_SYSTEM_PROMPT =
  "You are a helpful assistant embedded in a chat application. Answer the user's " +
  "question clearly and concisely. If a conversation transcript is provided as " +
  "context, use it to inform your answer, but you may also answer general " +
  "questions unrelated to the transcript.";

function describeSender(userId: string, names: Map<string, string>): string {
  return names.get(userId) ?? "Unknown user";
}

function displayName(user: { firstName?: string | null; lastName?: string | null; username: string }): string {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return fullName || user.username;
}

class AiService {
  /**
   * Loads the last N messages of a conversation (validating the caller is a
   * participant via `conversationService.getMessages`) and resolves sender
   * display names, oldest-first, ready to be dropped into a prompt.
   */
  private async buildTranscript(userId: string, conversationId: string, count?: number): Promise<TranscriptLine[]> {
    const { messages } = await conversationService.getMessages(userId, conversationId, {
      limit: count ?? aiConfig.maxContextMessages
    });

    const senderIds = [...new Set(messages.map((message: Message) => message.senderId.toString()))];
    const users = await userRepository.findList({ _id: { $in: senderIds } });
    const names = new Map(users.map((user: any) => [(user.id ?? user._id).toString(), displayName(user)]));

    // `getMessages` returns newest-first; reverse for a natural reading order.
    return [...messages].reverse().map((message: Message) => ({
      senderName: describeSender(message.senderId.toString(), names),
      text: message.type === "text" ? (message.content ?? "") : `[shared a ${message.type}]`,
      sentAt: new Date(message.createdAt)
    }));
  }

  private formatTranscript(lines: TranscriptLine[]): string {
    if (lines.length === 0) {
      return "(no messages)";
    }
    return lines.map((line) => `${line.senderName}: ${line.text}`).join("\n");
  }

  /** Streams a summary of the last N messages of a conversation. */
  async summarizeConversation(userId: string, input: SummarizeConversationInput): Promise<AiTextStream> {
    const transcript = await this.buildTranscript(userId, input.conversationId, input.count);

    return streamText({
      model: getAiModel(),
      system: SUMMARIZE_SYSTEM_PROMPT,
      prompt: `Summarize the following conversation:\n\n${this.formatTranscript(transcript)}`
    });
  }

  /** Streams an answer to a free-form question, optionally grounded in a conversation's recent messages. */
  async askQuestion(userId: string, input: AskQuestionInput): Promise<AiTextStream> {
    let system = ASK_SYSTEM_PROMPT;

    if (input.conversationId) {
      const transcript = await this.buildTranscript(userId, input.conversationId, input.count);
      system += `\n\nConversation context (oldest to newest):\n${this.formatTranscript(transcript)}`;
    }

    return streamText({
      model: getAiModel(),
      system,
      prompt: input.prompt
    });
  }
}

export const aiService = new AiService();
