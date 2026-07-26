import { apiClient } from "@/lib/axios/api-client";
import type { RegisterUserInput, LoginUserInput } from "@nexttalk/shared";
import type { AuthResponse } from "../types/auth.types";

export async function registerRequest(payload: RegisterUserInput): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/auth/register", payload);
  return data;
}

export async function loginRequest(payload: LoginUserInput): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>("/auth/login", payload);
  return data;
}

/** Uses the httpOnly refresh cookie; no body needed. Called silently on app boot. */
export async function refreshRequest(): Promise<{ accessToken: string }> {
  const { data } = await apiClient.post<{ accessToken: string }>("/auth/refresh");
  return data;
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post("/auth/logout");
}
