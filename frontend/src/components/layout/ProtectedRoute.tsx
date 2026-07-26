import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/features/auth/context/AuthContext";
import { PATHS } from "@/routes/paths";
import { Spinner } from "@/components/ui/Spinner";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status, isLoading } = useAuth();

  if (isLoading || status === "checking") {
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status" aria-live="polite">
        <Spinner />
        <span className="sr-only">Checking your session…</span>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to={PATHS.login} replace />;
  }

  return <>{children}</>;
}
