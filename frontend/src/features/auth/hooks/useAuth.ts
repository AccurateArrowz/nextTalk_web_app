import { useCallback } from "react";
import type { LoginUserInput, RegisterUserInput } from "@nexttalk/shared";
import { useAppSelector } from "@/app/hooks";
import { useLoginMutation, useLogoutMutation, useRegisterMutation } from "../api/auth.api";

/**
 * Drop-in replacement for the old context-based useAuth(): same shape
 * (status, user, isLoading, login/register/logout), but backed by the auth
 * Redux slice + RTK Query mutations instead of a reducer in a Context.
 */
export function useAuth() {
  const { status, user } = useAppSelector((state) => state.auth);
  const [loginMutation] = useLoginMutation();
  const [registerMutation] = useRegisterMutation();
  const [logoutMutation] = useLogoutMutation();

  const login = useCallback(
    async (payload: LoginUserInput) => {
      await loginMutation(payload).unwrap();
    },
    [loginMutation],
  );

  const register = useCallback(
    async (payload: RegisterUserInput) => {
      await registerMutation(payload).unwrap();
    },
    [registerMutation],
  );

  const logout = useCallback(async () => {
    await logoutMutation().unwrap();
  }, [logoutMutation]);

  return {
    status,
    user,
    isLoading: status === "checking",
    login,
    register,
    logout,
  };
}
