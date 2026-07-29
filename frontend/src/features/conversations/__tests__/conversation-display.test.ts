import { describe, it, expect } from "vitest";
import { getConversationDisplay } from "../utils/conversation-display";
import { mockConversation, mockConversationParticipant } from "@/__tests__/mocks/data";
import type { ConversationParticipantUser } from "../types/conversation.types";

function makeOtherUser(overrides?: Partial<ConversationParticipantUser>): ConversationParticipantUser {
  return {
    id: "friend_456",
    username: "frienduser",
    firstName: "Friend",
    lastName: "User",
    avatarUrl: null,
    status: { state: "online", lastSeenAt: new Date().toISOString() },
    ...overrides,
  };
}

describe("getConversationDisplay", () => {
  it("uses the group name and first initial for group conversations", () => {
    const group = mockConversation({ type: "group", name: "Friends Group" });
    const display = getConversationDisplay(group, "user_123");
    expect(display.title).toBe("Friends Group");
    expect(display.initial).toBe("F");
  });

  it("falls back to 'Group chat' when no group name exists", () => {
    const group = mockConversation({ type: "group", name: null });
    const display = getConversationDisplay(group, "user_123");
    expect(display.title).toBe("Group chat");
    expect(display.initial).toBe("G");
  });

  it("shows the other participant's full name for direct conversations", () => {
    const other = makeOtherUser({ firstName: "Alice", lastName: "Smith", username: "alice" });
    const direct = mockConversation({
      type: "direct",
      participants: [mockConversationParticipant({ userId: other })],
    });
    const display = getConversationDisplay(direct, "user_123");
    expect(display.title).toBe("Alice Smith");
    expect(display.avatarUrl).toBe(other.avatarUrl);
  });

  it("falls back to username when the other participant has no name", () => {
    const other = makeOtherUser({ firstName: null, lastName: null, username: "bob" });
    const direct = mockConversation({
      type: "direct",
      participants: [mockConversationParticipant({ userId: other })],
    });
    const display = getConversationDisplay(direct, "user_123");
    expect(display.title).toBe("bob");
  });

  it("defaults to 'Direct message' when current user is the only participant", () => {
    const self = makeOtherUser({ id: "user_123", username: "self" });
    const direct = mockConversation({
      type: "direct",
      participants: [mockConversationParticipant({ userId: self })],
    });
    const display = getConversationDisplay(direct, "user_123");
    expect(display.title).toBe("Direct message");
    expect(display.initial).toBe("D");
  });
});
