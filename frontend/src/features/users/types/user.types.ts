import type { UserPresence } from "@/features/auth/types/auth.types";

export interface PublicUser {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  status?: {
    state: UserPresence;
    lastSeenAt: string;
  };
}
