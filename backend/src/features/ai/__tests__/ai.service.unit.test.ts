import { describe, it, expect, vi, beforeEach } from "vitest";

const getMessagesMock = vi.fn();
const findListMock = vi.fn();
const getAiModelMock = vi.fn(() => "mock-model");
const streamTextMock = vi.fn((_options: Record<string, unknown>) => ({ textStream: (async function* () {})() }));

vi.mock("@features/conversations/conversation.service.js", () => ({
  conversationService: { getMessages: getMessagesMock }
}));

vi.mock("@features/users/user.repository.js", () => ({
  userRepository: { findList: findListMock }
}));

vi.mock("@config/ai.js", () => ({
  getAiModel: getAiModelMock,
  aiConfig: { maxContextMessages: 50 }
}));

vi.mock("ai", () => ({
  streamText: streamTextMock
}));

const { aiService } = await import("@features/ai/ai.service.js");

describe("AiService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("summarizeConversation", () => {
    it("builds an oldest-first transcript with resolved sender names and calls streamText", async () => {
      getMessagesMock.mockResolvedValue({
        hasMore: false,
        messages: [
          { id: "m2", senderId: "u1", type: "text", content: "second", createdAt: "2024-01-02T00:00:00.000Z" },
          { id: "m1", senderId: "u2", type: "text", content: "first", createdAt: "2024-01-01T00:00:00.000Z" }
        ]
      });
      findListMock.mockResolvedValue([
        { id: "u1", username: "alice", firstName: "Alice", lastName: null },
        { id: "u2", username: "bob", firstName: null, lastName: null }
      ]);

      await aiService.summarizeConversation("caller-id", { conversationId: "conv-1", count: 10 });

      expect(getMessagesMock).toHaveBeenCalledWith("caller-id", "conv-1", { limit: 10 });
      expect(streamTextMock).toHaveBeenCalledTimes(1);
      const call = streamTextMock.mock.calls[0][0];
      const prompt = call.prompt as string;
      expect(call.model).toBe("mock-model");
      expect(prompt).toContain("bob: first");
      expect(prompt).toContain("Alice: second");
      // oldest message ("first") should appear before the newest ("second")
      expect(prompt.indexOf("bob: first")).toBeLessThan(prompt.indexOf("Alice: second"));
    });

    it("falls back to the configured default context size when no count is given", async () => {
      getMessagesMock.mockResolvedValue({ hasMore: false, messages: [] });
      findListMock.mockResolvedValue([]);

      await aiService.summarizeConversation("caller-id", { conversationId: "conv-1" });

      expect(getMessagesMock).toHaveBeenCalledWith("caller-id", "conv-1", { limit: 50 });
    });

    it("describes non-text messages with a placeholder instead of raw content", async () => {
      getMessagesMock.mockResolvedValue({
        hasMore: false,
        messages: [
          { id: "m1", senderId: "u1", type: "image", createdAt: "2024-01-01T00:00:00.000Z" }
        ]
      });
      findListMock.mockResolvedValue([{ id: "u1", username: "alice" }]);

      await aiService.summarizeConversation("caller-id", { conversationId: "conv-1" });

      const call = streamTextMock.mock.calls[0][0];
      expect(call.prompt).toContain("alice: [shared a image]");
    });

    it("propagates access errors from conversationService without calling the model", async () => {
      const notFound = Object.assign(new Error("Conversation not found"), { statusCode: 404 });
      getMessagesMock.mockRejectedValue(notFound);

      await expect(
        aiService.summarizeConversation("caller-id", { conversationId: "conv-1" })
      ).rejects.toThrow("Conversation not found");
      expect(streamTextMock).not.toHaveBeenCalled();
    });
  });

  describe("askQuestion", () => {
    it("answers standalone questions without touching conversation data", async () => {
      await aiService.askQuestion("caller-id", { prompt: "What's the capital of France?" });

      expect(getMessagesMock).not.toHaveBeenCalled();
      const call = streamTextMock.mock.calls[0][0];
      expect(call.prompt).toBe("What's the capital of France?");
      expect(call.system).not.toContain("Conversation context");
    });

    it("includes conversation transcript as context when conversationId is provided", async () => {
      getMessagesMock.mockResolvedValue({
        hasMore: false,
        messages: [{ id: "m1", senderId: "u1", type: "text", content: "hi", createdAt: "2024-01-01T00:00:00.000Z" }]
      });
      findListMock.mockResolvedValue([{ id: "u1", username: "alice" }]);

      await aiService.askQuestion("caller-id", { prompt: "What did we discuss?", conversationId: "conv-1" });

      expect(getMessagesMock).toHaveBeenCalledWith("caller-id", "conv-1", { limit: 50 });
      const call = streamTextMock.mock.calls[0][0];
      expect(call.system).toContain("alice: hi");
      expect(call.prompt).toBe("What did we discuss?");
    });
  });
});
