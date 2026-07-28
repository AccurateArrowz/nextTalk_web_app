export type UserRole = "user" | "platformAdmin";
export type UserPresence = "online" | "offline" | "away";

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  allowMessageFromNonFriends?: boolean;
  focusMode?: boolean;
  status: {
    state: UserPresence;
    lastSeenAt: string;
  };
}

export interface AuthResponse {
  message: string;
  user: AuthUser;
  accessToken: string;
}
