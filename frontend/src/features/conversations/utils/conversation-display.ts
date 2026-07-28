import type { Conversation, ConversationParticipantUser } from "../types/conversation.types";

export interface ConversationDisplay {
  title: string;
  avatarUrl: string | null;
  initial: string;
}

function fullName(user: ConversationParticipantUser): string {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.username;
}

/**
 * Resolves what to show for a conversation row: the group's name/avatar, or
 * — for a direct chat — the other participant's name/avatar.
 */
export function getConversationDisplay(conversation: Conversation, currentUserId: string): ConversationDisplay {
  if (conversation.type === "group") {
    const title = conversation.name ?? "Group chat";
    return { title, avatarUrl: conversation.avatarUrl, initial: title.charAt(0).toUpperCase() };
  }

  const other = conversation.participants.find((participant) => participant.userId.id !== currentUserId)?.userId;
  const title = other ? fullName(other) : "Direct message";
  return { title, avatarUrl: other?.avatarUrl ?? null, initial: title.charAt(0).toUpperCase() };
}
