import { useState, type FormEvent, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { PATHS } from "@/routes/paths";
import { getApiErrorMessage } from "@/lib/api/get-api-error-message";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  useGetAdminUsersQuery,
  useCreateAdminUserMutation,
  useUpdateAdminUserMutation,
  useBroadcastMessageMutation,
} from "../api/admin.api";
import type { AdminUser } from "../types/admin.types";

type TabType = "users" | "register" | "broadcast";

interface UserRowProps {
  user: AdminUser;
  onToggleActive: (id: string, isActive: boolean) => void;
  isUpdating: boolean;
}

function UserRow({ user, onToggleActive, isUpdating }: UserRowProps) {
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
      <div className="flex flex-col gap-0.5">
        <span className="font-semibold text-slate-900">{user.username}</span>
        <span className="text-sm text-slate-600">{user.email}</span>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
            {user.role}
          </span>
          {!user.isActive && (
            <span className="rounded bg-red-100 px-1.5 py-0.5 font-medium text-red-700">
              banned
            </span>
          )}
        </div>
      </div>
      <Button
        type="button"
        variant={user.isActive ? "ghost" : "primary"}
        isLoading={isUpdating}
        onClick={() => onToggleActive(user.id, !user.isActive)}
        className="md:w-auto"
      >
        {user.isActive ? "Ban user" : "Unban user"}
      </Button>
    </li>
  );
}

export function AdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("users");
  const [search, setSearch] = useState("");

  const { data, isLoading, isFetching } = useGetAdminUsersQuery({
    search: search.trim() || undefined,
    page: 1,
    limit: 50,
  });

  const [createUser, { isLoading: isCreating }] = useCreateAdminUserMutation();
  const [updateUser, { isLoading: isUpdating }] = useUpdateAdminUserMutation();
  const [broadcast, { isLoading: isBroadcasting }] = useBroadcastMessageMutation();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    role: "user" as const,
    firstName: "",
    lastName: "",
  });

  const [broadcastText, setBroadcastText] = useState("");

  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState(false);
  const [broadcastError, setBroadcastError] = useState<string | null>(null);
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  const handleFormChange = (field: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreateSuccess(false);

    const payload = {
      ...form,
      firstName: form.firstName.trim() || undefined,
      lastName: form.lastName.trim() || undefined,
    };

    try {
      await createUser(payload).unwrap();
      setForm({
        username: "",
        email: "",
        password: "",
        role: "user",
        firstName: "",
        lastName: "",
      });
      setCreateSuccess(true);
    } catch (err) {
      setCreateError(getApiErrorMessage(err, "Failed to create user. Please try again."));
    }
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      await updateUser({ id, isActive }).unwrap();
    } catch {
      // Error is surfaced through RTK Query; the list will remain unchanged.
    }
  };

  const handleBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    setBroadcastError(null);
    setBroadcastSuccess(false);

    if (!broadcastText.trim()) {
      setBroadcastError("Broadcast message cannot be empty.");
      return;
    }

    try {
      await broadcast({ content: broadcastText.trim() }).unwrap();
      setBroadcastText("");
      setBroadcastSuccess(true);
    } catch (err) {
      setBroadcastError(getApiErrorMessage(err, "Failed to send broadcast. Please try again."));
    }
  };

  const tabs = [
    { id: "users" as const, label: "Users", icon: "👥" },
    { id: "register" as const, label: "Register User", icon: "➕" },
    { id: "broadcast" as const, label: "Broadcast Message", icon: "📢" },
  ];

  return (
    <div className="min-h-dvh bg-secondary p-4 md:p-8">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin panel</h1>
            <p className="text-sm text-slate-600">Signed in as {user?.username}</p>
          </div>
          <Link to={PATHS.conversations} className="text-sm font-medium text-primary hover:underline">
            Back to conversations
          </Link>
        </div>

        {/* Tabs */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Tab buttons */}
          <div className="flex flex-wrap gap-0 border-b border-slate-200">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 px-4 py-4 text-center text-sm font-medium transition-all sm:flex-none sm:px-6 ${
                  activeTab === tab.id
                    ? "border-b-2 border-primary text-primary"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="min-h-96 w-full p-6 sm:min-h-[500px] md:min-h-[600px]">
            {/* Users Tab */}
            {activeTab === "users" && (
              <div className="space-y-4">
                <div>
                  <Input
                    label="Search users"
                    placeholder="Search by username, name or email"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <div className="mt-4">
                  {isLoading || isFetching ? (
                    <div className="flex justify-center py-8">
                      <Spinner />
                    </div>
                  ) : data && data.users.length > 0 ? (
                    <ul className="space-y-3">
                      {data.users.map((u) => (
                        <UserRow
                          key={u.id}
                          user={u}
                          onToggleActive={handleToggleActive}
                          isUpdating={isUpdating}
                        />
                      ))}
                    </ul>
                  ) : (
                    <p className="py-8 text-center text-sm text-slate-500">No users found.</p>
                  )}
                </div>
              </div>
            )}

            {/* Register User Tab */}
            {activeTab === "register" && (
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Username"
                    value={form.username}
                    onChange={handleFormChange("username")}
                    required
                    minLength={4}
                  />
                  <Input
                    label="Email"
                    type="email"
                    value={form.email}
                    onChange={handleFormChange("email")}
                    required
                  />
                  <Input
                    label="Password"
                    type="password"
                    value={form.password}
                    onChange={handleFormChange("password")}
                    required
                    minLength={6}
                  />
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="role" className="text-sm font-medium text-slate-700">
                      Role
                    </label>
                    <select
                      id="role"
                      value={form.role}
                      onChange={handleFormChange("role")}
                      className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500"
                    >
                      <option value="user">user</option>
                      <option value="platformAdmin">platformAdmin</option>
                    </select>
                  </div>
                  <Input
                    label="First name"
                    value={form.firstName}
                    onChange={handleFormChange("firstName")}
                  />
                  <Input
                    label="Last name"
                    value={form.lastName}
                    onChange={handleFormChange("lastName")}
                  />
                </div>

                {createError && (
                  <p className="text-sm text-red-600" role="alert">
                    {createError}
                  </p>
                )}
                {createSuccess && (
                  <p className="text-sm text-green-600" role="status">
                    User created successfully.
                  </p>
                )}

                <Button type="submit" isLoading={isCreating}>
                  Create user
                </Button>
              </form>
            )}

            {/* Broadcast Message Tab */}
            {activeTab === "broadcast" && (
              <form onSubmit={handleBroadcast} className="space-y-4">
                <p className="text-sm text-slate-600">
                  Sends a message from <strong>NexTalk</strong> to all currently connected users.
                </p>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="broadcast" className="text-sm font-medium text-slate-700">
                    Message
                  </label>
                  <textarea
                    id="broadcast"
                    value={broadcastText}
                    onChange={(e) => setBroadcastText(e.target.value)}
                    rows={6}
                    maxLength={2000}
                    className="w-full resize-none rounded-lg border border-slate-300 bg-white p-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500"
                    placeholder="Type the announcement here..."
                  />
                </div>

                {broadcastError && (
                  <p className="text-sm text-red-600" role="alert">
                    {broadcastError}
                  </p>
                )}
                {broadcastSuccess && (
                  <p className="text-sm text-green-600" role="status">
                    Broadcast sent.
                  </p>
                )}

                <Button type="submit" isLoading={isBroadcasting}>
                  Send broadcast
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
