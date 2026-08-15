import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useSearchUsersQuery, useLazySearchUsersQuery } from "@/features/users/api/users.api";
import { useCreateConversationMutation } from "@/features/conversations/api/conversations.api";
import { useGetFriendsQuery, useSendFriendRequestMutation } from "@/features/friendships/api/friendships.api";
import { Spinner } from "@/components/ui/Spinner";
import { PATHS } from "@/routes/paths";
import { cn } from "@/lib/utils/cn";

type Mode = "start" | "contact" | "group";

function ActionButton({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-slate-100 disabled:opacity-50"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white">
        {icon}
      </span>
      <span className="text-sm font-semibold text-slate-900">{label}</span>
    </button>
  );
}

export function CreateNewChatPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [mode, setMode] = useState<Mode>("start");
  const [animateIn, setAnimateIn] = useState(false);

  const [contactUsername, setContactUsername] = useState("");
  const [foundUser, setFoundUser] = useState<{
    id: string;
    username: string;
    firstName: string | null;
    lastName: string | null;
    avatarUrl: string | null;
  } | null>(null);
  const [contactError, setContactError] = useState("");
  const [contactSuccess, setContactSuccess] = useState("");

  const [groupName, setGroupName] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [allowHistory, setAllowHistory] = useState(false);
  const [groupError, setGroupError] = useState("");

  const { data: users, isLoading } = useSearchUsersQuery(debouncedQuery, {
    skip: debouncedQuery.length === 0,
  });
  const [searchUser, { isFetching: isSearching }] = useLazySearchUsersQuery();
  const [createConversation, { isLoading: isCreatingConversation }] = useCreateConversationMutation();
  const { data: friends, isLoading: isLoadingFriends } = useGetFriendsQuery();
  const [sendFriendRequest, { isLoading: isSendingRequest }] = useSendFriendRequestMutation();

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    setAnimateIn(false);
    const timeout = setTimeout(() => setAnimateIn(true), 30);
    return () => clearTimeout(timeout);
  }, [mode]);

  if (!user) {
    return (
      <div className="flex h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const handleSelectUser = async (targetUserId: string) => {
    try {
      const conversation = await createConversation({ type: "direct", targetUserId }).unwrap();
      navigate(`${PATHS.conversations}/${conversation.id}`);
    } catch {
      // Error is surfaced via the mutation state if needed.
    }
  };

  const handleContactAdd = async () => {
    setContactError("");
    setContactSuccess("");
    setFoundUser(null);

    const trimmed = contactUsername.trim();
    if (!trimmed) {
      setContactError("Please enter a username.");
      return;
    }

    try {
      const results = await searchUser(trimmed).unwrap();
      const match = results.find(
        (u) => u.username.toLowerCase() === trimmed.toLowerCase()
      );

      if (!match) {
        setContactError("Username not found.");
        return;
      }

      setFoundUser(match);
      await sendFriendRequest(match.id).unwrap();
      setContactSuccess(
        `Friend request sent to ${
          match.firstName ? `${match.firstName} ${match.lastName ?? ""}`.trim() : match.username
        }.`
      );
    } catch (err: any) {
      setContactError(err?.data?.message ?? "Could not send friend request.");
    }
  };

  const toggleParticipant = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCreateGroup = async () => {
    setGroupError("");
    const name = groupName.trim();
    if (!name) {
      setGroupError("Please enter a group name.");
      return;
    }
    const participantIds = Array.from(selectedIds);
    if (participantIds.length === 0) {
      setGroupError("Select at least one friend.");
      return;
    }

    try {
      const conversation = await createConversation({
        type: "group",
        name,
        participantIds,
        allowHistoryForNewMembers: allowHistory,
      }).unwrap();
      navigate(`${PATHS.conversations}/${conversation.id}`);
    } catch (err: any) {
      setGroupError(err?.data?.message ?? "Could not create group.");
    }
  };

  const groupIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
      <path d="M4.5 6.375a3.375 3.375 0 1 1 6.75 0 3.375 3.375 0 0 1-6.75 0Zm9 0a3.375 3.375 0 1 1 6.75 0 3.375 3.375 0 0 1-6.75 0ZM3 14.625a3.375 3.375 0 0 1 3.375-3.375h1.5A3.375 3.375 0 0 1 11.25 14.625v1.875a.375.375 0 0 1-.375.375h-7.5a.375.375 0 0 1-.375-.375v-1.875ZM15 14.625a3.375 3.375 0 0 1 3.375-3.375h1.5A3.375 3.375 0 0 1 23.25 14.625v1.875a.375.375 0 0 1-.375.375h-7.5a.375.375 0 0 1-.375-.375v-1.875Z" />
    </svg>
  );

  const contactIcon = (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
      <path d="M12 2.25a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm-6.75 14.25a.75.75 0 0 1 .75-.75h12a.75.75 0 0 1 .75.75v.75c0 1.26-1.146 2.25-2.55 2.25H7.8c-1.404 0-2.55-.99-2.55-2.25v-.75ZM18.75 9a.75.75 0 0 0-1.5 0v2.25H15a.75.75 0 0 0 0 1.5h2.25V15a.75.75 0 0 0 1.5 0v-2.25H21a.75.75 0 0 0 0-1.5h-2.25V9Z" />
    </svg>
  );

  return (
    <div className="h-dvh flex flex-col bg-secondary">
      <div className="grid flex-1 min-h-0 grid-cols-1 grid-rows-1 md:grid-cols-[360px_1fr]">
        <aside
          className={cn(
            "h-full flex flex-col border-r border-slate-200 bg-white",
            mode !== "start" ? "hidden md:flex" : "flex"
          )}
        >
          <header className="flex items-center gap-3 border-b border-slate-200 px-3 py-4">
            <button
              type="button"
              onClick={() => navigate(PATHS.conversations)}
              className="rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              aria-label="Back to conversations"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-6 w-6"
              >
                <path
                  fillRule="evenodd"
                  d="M11.03 3.97a.75.75 0 0 1 0 1.06L6.81 9.25H20a.75.75 0 0 1 0 1.5H6.81l4.22 4.22a.75.75 0 1 1-1.06 1.06l-5.5-5.5a.75.75 0 0 1 0-1.06l5.5-5.5a.75.75 0 0 1 1.06 0Z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <h1 className="text-lg font-bold text-slate-900">New chat</h1>
          </header>

          <div className="px-4 py-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5 text-slate-400"
              >
                <path
                  fillRule="evenodd"
                  d="M10.5 3.75a6.75 6.75 0 1 0 0 13.5 6.75 6.75 0 0 0 0-13.5ZM2.25 10.5a8.25 8.25 0 1 1 14.59 5.28l4.69 4.69a.75.75 0 1 1-1.06 1.06l-4.69-4.69A8.25 8.25 0 0 1 2.25 10.5Z"
                  clipRule="evenodd"
                />
              </svg>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name or number"
                className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col px-4 pb-2">
            <ActionButton label="New group" icon={groupIcon} onClick={() => setMode("group")} />
            <ActionButton label="New contact" icon={contactIcon} onClick={() => setMode("contact")} />
          </div>

          <div className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Contacts
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoadingFriends && (
              <div className="flex items-center justify-center py-8">
                <Spinner />
              </div>
            )}

            {!isLoadingFriends &&
              friends
                ?.filter((f) => f.friendshipStatus === "accepted")
                .map((f) => {
                  const name = f.firstName
                    ? `${f.firstName} ${f.lastName ?? ""}`.trim()
                    : f.username;
                  const initial = (f.firstName?.charAt(0) ?? f.username.charAt(0)).toUpperCase();

                  return (
                    <button
                      key={f.id}
                      type="button"
                      disabled={isCreatingConversation}
                      onClick={() => handleSelectUser(f.id)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-100 disabled:opacity-50"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-slate-100 text-sm font-semibold text-slate-600">
                        {f.avatarUrl ? (
                          <img src={f.avatarUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          initial
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-slate-900">
                          {name}
                        </span>
                        <span className="block truncate text-sm text-slate-500">@{f.username}</span>
                      </span>
                    </button>
                  );
                })}

            {!isLoadingFriends &&
              !debouncedQuery &&
              friends?.filter((f) => f.friendshipStatus === "accepted").length === 0 && (
                <p className="px-4 py-6 text-sm text-slate-500">
                  No contacts yet. Add a friend to start chatting.
                </p>
              )}

            {isLoading && (
              <div className="flex items-center justify-center py-8">
                <Spinner />
              </div>
            )}

            {debouncedQuery && !isLoading && users?.length === 0 && (
              <p className="px-4 py-6 text-sm text-slate-500">No users found.</p>
            )}

            {users?.map((u) => {
              const name = u.firstName
                ? `${u.firstName} ${u.lastName ?? ""}`.trim()
                : u.username;
              const initial = (u.firstName?.charAt(0) ?? u.username.charAt(0)).toUpperCase();

              return (
                <button
                  key={u.id}
                  type="button"
                  disabled={isCreatingConversation}
                  onClick={() => handleSelectUser(u.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-100 disabled:opacity-50"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-slate-100 text-sm font-semibold text-slate-600">
                    {u.avatarUrl ? (
                      <img src={u.avatarUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      initial
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-900">{name}</span>
                    <span className="block truncate text-sm text-slate-500">@{u.username}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <main
          className={cn(
            "h-full flex-col bg-secondary md:flex",
            mode !== "start" ? "flex" : "hidden"
          )}
        >
          <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-3 py-4 md:hidden">
            <button
              type="button"
              onClick={() => setMode("start")}
              className="rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100"
              aria-label="Back"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-6 w-6"
              >
                <path
                  fillRule="evenodd"
                  d="M11.03 3.97a.75.75 0 0 1 0 1.06L6.81 9.25H20a.75.75 0 0 1 0 1.5H6.81l4.22 4.22a.75.75 0 1 1-1.06 1.06l-5.5-5.5a.75.75 0 0 1 0-1.06l5.5-5.5a.75.75 0 0 1 1.06 0Z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <h2 className="text-lg font-bold text-slate-900">
              {mode === "contact" ? "New contact" : mode === "group" ? "New group" : "nextTalk"}
            </h2>
          </header>

          <div className="flex flex-1 items-center justify-center p-6">
            <div
              className={cn(
                "w-full rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-500 ease-out",
                mode === "group" ? "max-w-md p-8" : "max-w-sm p-6",
                animateIn ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
              )}
            >
              {mode === "start" && (
                <div className="text-center">
                  <h2 className="mb-2 text-2xl font-bold text-slate-900">nextTalk</h2>
                  <p className="text-sm text-slate-600">
                    Start a new conversation with your friends and colleagues. Search by name or
                    number and stay connected securely.
                  </p>
                </div>
              )}

              {mode === "contact" && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-slate-900">New contact</h3>
                  <div>
                    <label htmlFor="contact-username" className="mb-1 block text-sm font-medium text-slate-700">
                      Username
                    </label>
                    <input
                      id="contact-username"
                      value={contactUsername}
                      onChange={(e) => {
                        setContactUsername(e.target.value);
                        setContactError("");
                        setContactSuccess("");
                        setFoundUser(null);
                      }}
                      placeholder="Enter a username"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-first" className="mb-1 block text-sm font-medium text-slate-700">
                      First name
                    </label>
                    <input
                      id="contact-first"
                      readOnly
                      value={foundUser?.firstName ?? ""}
                      placeholder="—"
                      className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-last" className="mb-1 block text-sm font-medium text-slate-700">
                      Last name
                    </label>
                    <input
                      id="contact-last"
                      readOnly
                      value={foundUser?.lastName ?? ""}
                      placeholder="—"
                      className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
                    />
                  </div>

                  {contactError && <p className="text-sm text-red-600">{contactError}</p>}
                  {contactSuccess && <p className="text-sm text-green-600">{contactSuccess}</p>}

                  <button
                    type="button"
                    onClick={handleContactAdd}
                    disabled={isSearching || isSendingRequest}
                    className="w-full rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
                  >
                    {isSearching || isSendingRequest ? "Adding…" : "Add"}
                  </button>
                </div>
              )}

              {mode === "group" && (
                <div className="space-y-4 text-base">
                  <h3 className="text-xl font-bold text-slate-900">New group</h3>
                  <div>
                    <label htmlFor="group-name" className="mb-1 block font-medium text-slate-700">
                      Group name
                    </label>
                    <input
                      id="group-name"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder="e.g. Work friends"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <span className="mb-1 block font-medium text-slate-700">Invite friends</span>
                    <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2">
                      {isLoadingFriends ? (
                        <div className="flex items-center justify-center py-6">
                          <Spinner />
                        </div>
                      ) : friends && friends.length > 0 ? (
                        <ul className="space-y-1">
                          {friends.map((f) => {
                            const name = f.firstName
                              ? `${f.firstName} ${f.lastName ?? ""}`.trim()
                              : f.username;
                            const initial = (f.firstName?.charAt(0) ?? f.username.charAt(0)).toUpperCase();
                            return (
                              <li key={f.id}>
                                <label className="flex cursor-pointer items-center gap-3 rounded-xl p-2 transition-colors hover:bg-slate-100">
                                  <input
                                    type="checkbox"
                                    checked={selectedIds.has(f.id)}
                                    onChange={() => toggleParticipant(f.id)}
                                    className="h-4 w-4 rounded border-slate-300 accent-primary text-primary focus:ring-primary"
                                  />
                                  <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/20 bg-slate-100 text-xs font-semibold text-slate-600">
                                    {f.avatarUrl ? (
                                      <img src={f.avatarUrl} alt="" className="h-full w-full object-cover" />
                                    ) : (
                                      initial
                                    )}
                                  </span>
                                  <span className="min-w-0 flex-1 font-semibold text-slate-900">
                                    {name}
                                  </span>
                                </label>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="py-6 text-center text-slate-500">No friends to invite yet.</p>
                      )}
                    </div>
                  </div>

                  <label htmlFor="allow-history" className="flex cursor-pointer items-center gap-3">
                    <div className="relative inline-flex h-6 w-11 shrink-0 items-center">
                      <input
                        id="allow-history"
                        type="checkbox"
                        checked={allowHistory}
                        onChange={(e) => setAllowHistory(e.target.checked)}
                        className="peer sr-only"
                      />
                      <span className="absolute inset-0 rounded-full bg-slate-300 transition peer-checked:bg-primary peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary peer-focus:ring-offset-2" />
                      <span className="absolute left-1 top-1 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-5" />
                    </div>
                    <span className="text-slate-700">Allow history to new users</span>
                  </label>

                  {groupError && <p className="text-sm text-red-600">{groupError}</p>}

                  <button
                    type="button"
                    onClick={handleCreateGroup}
                    disabled={isCreatingConversation}
                    className="w-full rounded-xl bg-primary px-4 py-2 font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
                  >
                    {isCreatingConversation ? "Creating…" : "Create group"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
