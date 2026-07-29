import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { PATHS } from "@/routes/paths";
import { Spinner } from "@/components/ui/Spinner";

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status" aria-live="polite">
        <Spinner />
        <span className="sr-only">Loading admin panel…</span>
      </div>
    );
  }

  if (user.role !== "platformAdmin") {
    return <Navigate to={PATHS.conversations} replace />;
  }

  return <>{children}</>;
}
