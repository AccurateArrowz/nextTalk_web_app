import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { connectSocket } from "@/lib/socket/socket-client";
import { cn } from "@/lib/utils/cn";
import type { BroadcastMessage } from "../types/admin.types";

interface BroadcastToast extends BroadcastMessage {
  id: string;
}

export function BroadcastListener() {
  const { status } = useAuth();
  const [broadcasts, setBroadcasts] = useState<BroadcastToast[]>([]);

  useEffect(() => {
    if (status !== "authenticated") {
      return;
    }

    const socket = connectSocket();

    const handleBroadcast = (message: BroadcastMessage) => {
      setBroadcasts((prev) => [
        ...prev,
        { ...message, id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}` },
      ]);
    };

    socket.on("broadcast:message", handleBroadcast);

    return () => {
      socket.off("broadcast:message", handleBroadcast);
    };
  }, [status]);

  const dismiss = (id: string) => {
    setBroadcasts((prev) => prev.filter((b) => b.id !== id));
  };

  if (broadcasts.length === 0) {
    return null;
  }

  return (
    <div
      className="fixed left-0 right-0 top-0 z-50 flex flex-col gap-3 p-4"
      aria-live="polite"
      aria-atomic="true"
    >
      {broadcasts.map((broadcast) => (
        <div
          key={broadcast.id}
          role="alert"
          className={cn(
            "mx-auto w-full max-w-2xl rounded-xl border border-primary/20 bg-white p-4 shadow-lg",
            "flex items-start gap-3"
          )}
        >
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900">
              {broadcast.from}
            </p>
            <p className="mt-0.5 whitespace-pre-wrap text-sm text-slate-700">
              {broadcast.content}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dismiss(broadcast.id)}
            aria-label="Dismiss broadcast"
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
