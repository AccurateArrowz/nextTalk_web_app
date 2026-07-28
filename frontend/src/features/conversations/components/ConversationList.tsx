import { Spinner } from "@/components/ui/Spinner";
import { useGetConversationsQuery } from "../api/conversations.api";
import { useConversationsRealtimeSync } from "../hooks/useConversationsRealtimeSync";
import { ConversationListItem } from "./ConversationListItem";

interface ConversationListProps {
  currentUserId: string;
  selectedId?: string;
}

export function ConversationList({ currentUserId, selectedId }: ConversationListProps) {
  const { data: conversations, isLoading, isError, refetch } = useGetConversationsQuery();

  useConversationsRealtimeSync(conversations);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-600" role="status">
        <Spinner />
        <span>Loading your conversations…</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-start gap-3 py-10 text-sm text-slate-600" role="alert">
        <p>Couldn&apos;t load your conversations.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-full border border-primary px-4 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!conversations || conversations.length === 0) {
    return (
      <div className="py-10 text-sm text-slate-600">
        You have no conversations yet. Start one from your friends list.
      </div>
    );
  }

  return (
    <ul className="flex w-full flex-col gap-1 pl-1.5 mb-1.5" aria-label="Conversations">
      {conversations.map((conversation) => (
        <ConversationListItem
          key={conversation.id}
          conversation={conversation}
          currentUserId={currentUserId}
          isSelected={selectedId === conversation.id}
        />
      ))}
    </ul>
  );
}
