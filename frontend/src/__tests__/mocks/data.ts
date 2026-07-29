import type { AuthUser } from "@/features/auth/types/auth.types";
import type { FriendProfile, Friendship } from "@/features/friendships/types/friendship.types";
import type { Conversation, ConversationMessage, ConversationParticipant } from "@/features/conversations/types/conversation.types";

/**
 * Mock data factories for consistent test data across all test suites.
 */

export const mockAuthUser = (overrides?: Partial<AuthUser>): AuthUser => ({
  id: "user_123",
  username: "testuser",
  email: "test@example.com",
  role: "user",
  firstName: "Test",
  lastName: "User",
  avatarUrl: null,
  status: {
    state: "online",
    lastSeenAt: new Date().toISOString(),
  },
  ...overrides,
});

export const mockFriendProfile = (overrides?: Partial<FriendProfile>): FriendProfile => ({
  id: "friend_456",
  username: "frienduser",
  firstName: "Friend",
  lastName: "User",
  avatarUrl: null,
  status: {
    state: "online",
  },
  friendshipId: "friendship_789",
  friendshipStatus: "accepted",
  isSender: false,
  ...overrides,
});

export const mockFriendship = (overrides?: Partial<Friendship>): Friendship => ({
  id: "friendship_789",
  userId: "user_123",
  friendId: "friend_456",
  status: "accepted",
  requestedBy: "user_123",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

export const mockConversationParticipant = (overrides?: Partial<ConversationParticipant>): ConversationParticipant => ({
  userId: mockFriendProfile({ id: "friend_456" }),
  role: "member",
  joinedAt: new Date().toISOString(),
  visibleFrom: null,
  ...overrides,
});

export const mockConversation = (overrides?: Partial<Conversation>): Conversation => ({
  id: "conv_001",
  type: "direct",
  name: null,
  avatarUrl: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  participants: [mockConversationParticipant()],
  allowHistoryForNewMembers: false,
  lastMessage: null,
  ...overrides,
});

export const mockConversationMessage = (overrides?: Partial<ConversationMessage>): ConversationMessage => ({
  id: "msg_001",
  conversationId: "conv_001",
  senderId: "user_123",
  type: "text",
  content: "Hello, this is a test message",
  readBy: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...overrides,
});

export const mockAuthResponse = (overrides?: Partial<AuthUser>) => ({
  user: mockAuthUser(overrides),
  accessToken: "mock-access-token",
  message: "Success",
});
