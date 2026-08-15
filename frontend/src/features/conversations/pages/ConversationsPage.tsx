import { Link, useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useGetConversationsQuery } from "@/features/conversations/api/conversations.api";
import { ConversationList } from "@/features/conversations/components/ConversationList";
import { ConversationDetail } from "@/features/conversations/components/ConversationDetail";
import { Spinner } from "@/components/ui/Spinner";
import { cn } from "@/lib/utils/cn";
import { PATHS } from "@/routes/paths";

export function ConversationsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { data: conversations, isLoading } = useGetConversationsQuery();

  const handleLogout = async () => {
    try {
      await logout();
      navigate(PATHS.home, { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const selectedConversation = id ? conversations?.find((c) => c.id === id) : undefined;

  if (!user) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="h-dvh flex flex-col bg-secondary">
      <div className="grid flex-1 min-h-0 grid-cols-1 grid-rows-1 md:grid-cols-[320px_1fr]">
        <aside
          className={cn(
            "h-full flex flex-col border-r border-slate-200 bg-white",
            id ? "hidden md:flex" : "flex"
          )}
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
            <h1 className="text-lg font-bold text-slate-900">Conversations</h1>
            <Link
              to={PATHS.createNewChat}
              className="rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              aria-label="New chat"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-6 w-6"
              >
                <path
                  fillRule="evenodd"
                  d="M12 3.75a.75.75 0 0 1 .75.75v6.75h6.75a.75.75 0 0 1 0 1.5H12.75v6.75a.75.75 0 0 1-1.5 0V12.75H4.5a.75.75 0 0 1 0-1.5h6.75V4.5a.75.75 0 0 1 .75-.75Z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {isLoading ? (
              <div className="flex items-center justify-center py-10">
                <Spinner />
              </div>
            ) : (
              <ConversationList currentUserId={user.id} selectedId={id} />
            )}
          </div>
          <div className="border-t border-slate-200 p-3 bg-secondary transition-colors hover:bg-[#F5F0EC]">
            <div className="flex items-center gap-2">
              <Link
                to={PATHS.profile}
                className="flex-1 flex items-center gap-3 rounded-2xl p-2 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-slate-100 text-sm font-semibold text-slate-600">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    (user.firstName?.charAt(0) ?? user.username.charAt(0)).toUpperCase()
                  )}
                </span>
                <span className="text-sm font-semibold text-slate-900">
                  {user.firstName ? `${user.firstName} ${user.lastName ?? ""}`.trim() : user.username}
                </span>
              </Link>
              <button
                onClick={handleLogout}
                className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                aria-label="Logout"
                title="Logout"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-5 w-5"
                >
                  <path fillRule="evenodd" d="M16.5 3.75a1.5 1.5 0 0 1 1.5 1.5v13.5a1.5 1.5 0 0 1-1.5 1.5h-6a1.5 1.5 0 0 1-1.5-1.5V15a.75.75 0 0 0-1.5 0v4.5a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V5.25a3 3 0 0 0-3-3h-6a3 3 0 0 0-3 3V9A.75.75 0 0 0 9 9V5.25a1.5 1.5 0 0 1 1.5-1.5h6ZM5.78 8.47a.75.75 0 0 0-1.06 0l-3 3a.75.75 0 0 0 0 1.06l3 3a.75.75 0 0 0 1.06-1.06L4.06 12l1.72-1.72a.75.75 0 0 0 0-1.06Z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </aside>

        <main
          className={cn(
            "h-full flex flex-col bg-slate-50",
            id ? "flex" : "hidden md:flex"
          )}
        >
          {id ? (
            <ConversationDetail conversation={selectedConversation} currentUserId={user.id} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-slate-500">
              <div className="rounded-full bg-primary/10 p-4 text-primary">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-6 w-6"
                >
                  <path d="M4.913 2.658c2.075-.27 4.19-.408 6.337-.408 2.147 0 4.262.139 6.337.408 1.922.25 3.291 1.861 3.405 3.727a4.403 4.403 0 0 0-1.032-.211 50.89 50.89 0 0 0-8.42 0c-2.358.196-4.04 2.19-4.04 4.434v4.286a4.47 4.47 0 0 0 2.433 3.984L7.28 21.53A.75.75 0 0 1 6 21v-4.03a48.527 48.527 0 0 1-1.087-.128C2.905 16.58 1.5 14.833 1.5 12.862V6.638c0-1.97 1.405-3.718 3.413-3.979Z" />
                  <path d="M15.75 7.5c-1.376 0-2.739.057-4.086.169C10.124 7.797 9 9.103 9 10.609v4.285c0 1.507 1.128 2.814 2.67 2.94 1.243.102 2.5.157 3.768.165l2.782 2.781a.75.75 0 0 0 1.28-.53v-2.39l.33-.026c1.542-.125 2.67-1.433 2.67-2.94v-4.286c0-1.505-1.125-2.811-2.664-2.94A49.392 49.392 0 0 0 15.75 7.5Z" />
                </svg>
              </div>
              <p className="text-sm">Select a conversation to start messaging</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
