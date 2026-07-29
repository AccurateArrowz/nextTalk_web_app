import type { UserRole } from "@/features/auth/types/auth.types";

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  isActive: boolean;
  status?: {
    state: "online" | "offline" | "away";
    lastSeenAt: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AdminUsersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface CreateAdminUserInput {
  username: string;
  email: string;
  password: string;
  role: UserRole;
  firstName?: string;
  lastName?: string;
}

export interface UpdateAdminUserInput {
  id: string;
  isActive: boolean;
}

export interface BroadcastInput {
  content: string;
}

export interface BroadcastMessage {
  from: string;
  content: string;
  sentAt: string;
}
