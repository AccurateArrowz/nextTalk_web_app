export type SummarizeConversationInput = {
  conversationId: string;
  count?: number;
};

export type AskQuestionInput = {
  prompt: string;
  conversationId?: string;
  count?: number;
};

/** A single line of conversation transcript handed to the AI as context. */
export type TranscriptLine = {
  senderName: string;
  text: string;
  sentAt: Date;
};

/**
 * Narrow view of the AI SDK's `StreamTextResult` exposing only what the
 * controller needs. Declared explicitly (rather than relying on
 * `streamText`'s inferred return type) because that type references
 * internal, non-exported types from the `ai` package that TypeScript can't
 * emit into our `.d.ts` output.
 */
export type AiTextStream = {
  textStream: ReadableStream<string> & AsyncIterable<string>;
};
