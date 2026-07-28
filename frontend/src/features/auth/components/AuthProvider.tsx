import { useEffect, type ReactNode } from "react";
import { useRefreshMutation } from "../api/auth.api";

/**
 * Boots the session on app load: silently exchanges the httpOnly refresh
 * cookie for an access token so the session survives a hard reload. The
 * actual state transition happens in the `refresh` mutation's
 * onQueryStarted (see auth.api.ts), which dispatches into the auth slice.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [refresh] = useRefreshMutation();

  useEffect(() => {
    refresh();
  }, [refresh]);

  return <>{children}</>;
}
