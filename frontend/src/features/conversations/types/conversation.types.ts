import type { UserPresence } from "@/features/auth/types/auth.types";

export type ConversationType = "direct" | "group";
export type MessageType = "text" | "image" | "video" | "audio" | "file";

export interface ConversationParticipantUser {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  status: {
    state: UserPresence;
    lastSeenAt: string;
  };
}

export interface ConversationParticipant {
  /** Populated by the backend — the participant's public profile, not a raw id. */
  userId: ConversationParticipantUser;
  role: "admin" | "member";
  joinedAt: string;
  visibleFrom: string | null;
}

export interface ConversationLastMessage {
  text: string | null;
  senderId: string | null;
  sentAt: string | null;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  name: string | null;
  avatarUrl: string | null;
  participants: ConversationParticipant[];
  allowHistoryForNewMembers: boolean;
  lastMessage: ConversationLastMessage | null;
  createdAt: string;
  updatedAt: string;
}

/** Minimal shape of the `message:new` socket payload — a raw Message document. */
export interface ConversationSocketMessage {
  id: string;
  conversationId: string;
  senderId: string;
  type: MessageType;
  content?: string;
  createdAt: string;
}

export interface MessageMedia {
  url: string;
  mimeType: string;
  sizeBytes?: number;
  durationSeconds?: number;
  width?: number;
  height?: number;
  thumbnailUrl?: string;
  altText?: string | null;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  senderId: string;
  type: MessageType;
  content: string | null;
  media?: MessageMedia;
  readBy: { userId: string; readAt: string }[];
  createdAt: string;
  updatedAt: string;
}
