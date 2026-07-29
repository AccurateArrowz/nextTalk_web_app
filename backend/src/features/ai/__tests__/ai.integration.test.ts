import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

const streamTextMock = vi.fn();

beforeEach(() => {
  streamTextMock.mockReset();
});

vi.mock("ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("ai")>();
  return { ...actual, streamText: streamTextMock };
});

vi.mock("@config/ai.js", () => ({
  getAiModel: vi.fn(() => "mock-model"),
  aiConfig: { model: "mock-model", maxContextMessages: 50 }
}));

function mockStreamedReply(chunks: string[]) {
  streamTextMock.mockReturnValue({
    textStream: new ReadableStream<string>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(chunk);
        controller.close();
      }
    })
  });
}

const { app } = await import("@/__tests__/test-app.js");
const { createTestUser, authHeader } = await import("@/__tests__/helpers/auth.helper.js");

/** Sends and accepts a friend request so the two users can open a direct conversation. */
async function befriend(tokenA: string, tokenB: string, userBId: string) {
  const sendRes = await request(app)
    .post("/api/v1/friends/request")
    .set(authHeader(tokenA))
    .send({ recipientId: userBId });

  await request(app)
    .patch(`/api/v1/friends/request/${sendRes.body.data.friendship.id}`)
    .set(authHeader(tokenB))
    .send({ action: "accept" });
}

describe("AI Routes (integration)", () => {
  describe("POST /ai/ask", () => {
    it("requires authentication", async () => {
      const res = await request(app).post("/api/v1/ai/ask").send({ prompt: "hello" });
      expect(res.status).toBe(401);
    });

    it("rejects an empty prompt", async () => {
      const { accessToken } = await createTestUser();

      const res = await request(app)
        .post("/api/v1/ai/ask")
        .set(authHeader(accessToken))
        .send({ prompt: "" });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(streamTextMock).not.toHaveBeenCalled();
    });

    it("streams back the model's answer as plain text", async () => {
      const { accessToken } = await createTestUser();
      mockStreamedReply(["Hello, ", "world!"]);

      const res = await request(app)
        .post("/api/v1/ai/ask")
        .set(authHeader(accessToken))
        .send({ prompt: "Say hello" });

      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toContain("text/plain");
      expect(res.text).toBe("Hello, world!");
      expect(streamTextMock).toHaveBeenCalledTimes(1);
      expect(streamTextMock.mock.calls[0][0].prompt).toBe("Say hello");
    });

    it("returns 404 when conversationId does not belong to the caller", async () => {
      const { accessToken } = await createTestUser();
      const { user: stranger, accessToken: strangerToken } = await createTestUser();
      const { user: other, accessToken: otherToken } = await createTestUser();

      // Create a direct conversation between `stranger` and `other`, which `accessToken`'s user isn't part of.
      await befriend(strangerToken, otherToken, other.id);
      const convoRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(strangerToken))
        .send({ type: "direct", targetUserId: other.id });
      const conversationId = convoRes.body.data.conversation.id;

      const res = await request(app)
        .post("/api/v1/ai/ask")
        .set(authHeader(accessToken))
        .send({ prompt: "Summarize this for me", conversationId });

      expect(res.status).toBe(404);
      expect(streamTextMock).not.toHaveBeenCalled();
    });
  });

  describe("POST /ai/conversations/:id/summarize", () => {
    it("streams a summary built from the conversation's messages", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();
      await befriend(token1, token2, user2.id);

      const convoRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({ type: "direct", targetUserId: user2.id });
      const conversationId = convoRes.body.data.conversation.id;

      await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token1))
        .send({ content: "Are we still on for lunch?" });
      await request(app)
        .post(`/api/v1/conversations/${conversationId}/messages`)
        .set(authHeader(token2))
        .send({ content: "Yes, see you at noon." });

      mockStreamedReply(["They agreed to meet for lunch at noon."]);

      const res = await request(app)
        .post(`/api/v1/ai/conversations/${conversationId}/summarize`)
        .set(authHeader(token1))
        .send({});

      expect(res.status).toBe(200);
      expect(res.text).toBe("They agreed to meet for lunch at noon.");

      const promptArg = streamTextMock.mock.calls[0][0].prompt as string;
      expect(promptArg).toContain("Are we still on for lunch?");
      expect(promptArg).toContain("Yes, see you at noon.");
    });

    it("rejects a caller who isn't a participant of the conversation", async () => {
      const { user: user1, accessToken: token1 } = await createTestUser();
      const { user: user2, accessToken: token2 } = await createTestUser();
      await befriend(token1, token2, user2.id);
      const { accessToken: outsiderToken } = await createTestUser();

      const convoRes = await request(app)
        .post("/api/v1/conversations")
        .set(authHeader(token1))
        .send({ type: "direct", targetUserId: user2.id });
      const conversationId = convoRes.body.data.conversation.id;

      const res = await request(app)
        .post(`/api/v1/ai/conversations/${conversationId}/summarize`)
        .set(authHeader(outsiderToken))
        .send({});

      expect(res.status).toBe(404);
      expect(streamTextMock).not.toHaveBeenCalled();
    });
  });
});
