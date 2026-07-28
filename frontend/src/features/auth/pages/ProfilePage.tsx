import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useUpdateMeMutation } from "@/features/auth/api/auth.api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { PATHS } from "@/routes/paths";
import { cn } from "@/lib/utils/cn";
import type { AuthUser } from "@/features/auth/types/auth.types";

function getInitial(user: AuthUser): string {
  return (user.firstName?.charAt(0) ?? user.username.charAt(0)).toUpperCase();
}

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}

function Toggle({ checked, onChange, label, description }: ToggleProps) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <span className="flex flex-col">
        <span className="text-sm font-semibold text-slate-900">{label}</span>
        {description && <span className="text-xs text-slate-500">{description}</span>}
      </span>
      <span className="relative inline-flex shrink-0 items-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex h-6 w-11 items-center rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2",
            checked ? "bg-primary" : "bg-slate-300"
          )}
        >
          <span
            className={cn(
              "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
              checked ? "translate-x-6" : "translate-x-1"
            )}
          />
        </span>
      </span>
    </label>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  const [updateMe, { isLoading, error, isSuccess }] = useUpdateMeMutation();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [allowMessages, setAllowMessages] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFirstName(user.firstName ?? "");
      setLastName(user.lastName ?? "");
      setAllowMessages(user.allowMessageFromNonFriends ?? true);
      setFocusMode(user.focusMode ?? false);
      setPreviewUrl(user.avatarUrl);
      setSelectedFile(null);
    }
  }, [user]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const formData = new FormData();
    formData.append("firstName", firstName);
    formData.append("lastName", lastName);
    formData.append("allowMessageFromNonFriends", String(allowMessages));
    formData.append("focusMode", String(focusMode));
    if (selectedFile) {
      formData.append("profileImage", selectedFile);
    }

    try {
      await updateMe(formData).unwrap();
    } catch {
      // RTK Query surfaces the error in the `error` property.
    }
  };

  const errorMessage = (() => {
    if (!error) return null;
    if ("data" in error && error.data && typeof error.data === "object" && "message" in error.data) {
      return String((error.data as { message: unknown }).message);
    }
    return "Failed to update profile. Please try again.";
  })();

  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-secondary p-4 md:p-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">Your Profile</h1>
          <Link to={PATHS.conversations} className="text-sm font-medium text-primary hover:underline">
            Back to conversations
          </Link>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-col items-center gap-3">
            <label className="relative flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-slate-100 text-2xl font-semibold text-slate-600 ring-2 ring-primary/20 ring-offset-2">
              {previewUrl ? (
                <img src={previewUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span aria-hidden="true">{getInitial(user)}</span>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            <p className="text-xs text-slate-500">Tap the avatar to change photo</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="First name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First name"
            />
            <Input
              label="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Last name"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">Username</span>
              <span className="flex h-11 items-center truncate rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500 cursor-not-allowed">
                {user.username}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-slate-700">Email</span>
              <span className="flex h-11 items-center truncate rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500 cursor-not-allowed">
                {user.email}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Toggle
              label="Allow messages from non-friends"
              description="Anyone can message you even if you're not friends."
              checked={allowMessages}
              onChange={setAllowMessages}
            />
            <Toggle
              label="Focus mode"
              description="Minimize distractions while you're working."
              checked={focusMode}
              onChange={setFocusMode}
            />
          </div>

          {errorMessage && (
            <p className="text-sm text-red-600" role="alert">
              {errorMessage}
            </p>
          )}

          {isSuccess && (
            <p className="text-sm text-green-600" role="status">
              Profile updated successfully.
            </p>
          )}

          <Button type="submit" isLoading={isLoading}>
            Save changes
          </Button>
        </form>
      </div>
    </div>
  );
}
