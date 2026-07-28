import { Link } from "react-router-dom";
import { PATHS } from "@/routes/paths";
import type { Conversation } from "../types/conversation.types";
import { getConversationDisplay } from "../utils/conversation-display";

function formatTimestamp(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  return isToday
    ? date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
    : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

interface ConversationListItemProps {
  conversation: Conversation;
  currentUserId: string;
  isSelected?: boolean;
}

export function ConversationListItem({ conversation, currentUserId, isSelected }: ConversationListItemProps) {
  const { title, avatarUrl, initial } = getConversationDisplay(conversation, currentUserId);
  const lastMessageText = conversation.lastMessage?.text ?? "No messages yet";
  const isUnreadSenderOther =
    conversation.lastMessage?.senderId !== null && conversation.lastMessage?.senderId !== currentUserId;

  return (
    <li>
      <Link
        to={`${PATHS.conversations}/${conversation.id}`}
        className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-secondary ${isSelected ? "bg-primary/10 ring-1 ring-primary/30" : ""}`}
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-slate-100 text-sm font-semibold text-slate-600">
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            initial
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-sm font-semibold text-slate-900">{title}</span>
            {conversation.lastMessage?.sentAt && (
              <span className="shrink-0 text-xs text-slate-500">
                {formatTimestamp(conversation.lastMessage.sentAt)}
              </span>
            )}
          </span>
          <span
            className={`block truncate text-sm ${isUnreadSenderOther ? "font-medium text-slate-800" : "text-slate-500"}`}
          >
            {lastMessageText}
          </span>
        </span>
      </Link>
    </li>
  );
}
