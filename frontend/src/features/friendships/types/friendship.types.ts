import type { UserPresence } from "@/features/auth/types/auth.types";

export interface FriendProfile {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  status: { state: UserPresence };
  friendshipId: string;
  friendshipStatus: "pending" | "accepted" | "blocked";
  isSender: boolean;
}

export interface Friendship {
  id: string;
  userId: string;
  friendId: string;
  status: "pending" | "accepted" | "blocked";
  requestedBy: string;
  createdAt: string;
  updatedAt: string;
}
