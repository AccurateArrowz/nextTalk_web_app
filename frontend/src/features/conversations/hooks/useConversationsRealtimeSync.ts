import { useEffect } from "react";
import { useAppDispatch } from "@/app/hooks";
import { getSocket } from "@/lib/socket/socket-client";
import { conversationsApi } from "../api/conversations.api";
import type { Conversation, ConversationSocketMessage } from "../types/conversation.types";

function toDisplayText(message: ConversationSocketMessage): string {
  if (message.type === "text") return message.content ?? "";
  return `[${message.type.charAt(0).toUpperCase()}${message.type.slice(1)}]`;
}

/**
 * Keeps the cached conversation list in sync with realtime activity:
 * - joins every conversation's socket room so `message:new` events for the
 *   whole inbox reach this client (not just the currently open chat)
 * - on `message:new`, updates that conversation's lastMessage/updatedAt in
 *   the RTK Query cache and bumps it to the top of the list, without
 *   refetching from the server
 */
export function useConversationsRealtimeSync(conversations: Conversation[] | undefined) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !conversations?.length) return;

    conversations.forEach((conversation) => {
      socket.emit("conversation:join", conversation.id);
    });
  }, [conversations]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    function handleNewMessage(message: ConversationSocketMessage) {
      dispatch(
        conversationsApi.util.updateQueryData("getConversations", undefined, (draft) => {
          const index = draft.findIndex((conversation) => conversation.id === message.conversationId);
          if (index === -1) return;

          const [conversation] = draft.splice(index, 1);
          conversation.lastMessage = {
            text: toDisplayText(message),
            senderId: message.senderId,
            sentAt: message.createdAt,
          };
          conversation.updatedAt = message.createdAt;
          draft.unshift(conversation);
        }),
      );
    }

    socket.on("message:new", handleNewMessage);
    return () => {
      socket.off("message:new", handleNewMessage);
    };
  }, [dispatch]);
}
