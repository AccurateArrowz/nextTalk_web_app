import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from "react";
import type { LoginUserInput, RegisterUserInput } from "@nexttalk/shared";
import { loginRequest, logoutRequest, refreshRequest, registerRequest } from "../api/auth.api";
import { setAccessToken } from "@/lib/axios/token-manager";
import { connectSocket, disconnectSocket } from "@/lib/socket/socket-client";
import type { AuthUser } from "../types/auth.types";

type AuthStatus = "checking" | "authenticated" | "unauthenticated";

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
}

type AuthAction =
  | { type: "AUTH_SUCCESS"; user: AuthUser }
  // Silent refresh only returns a token, not the user — see note below.
  | { type: "TOKEN_ONLY_SUCCESS" }
  | { type: "AUTH_FAILURE" }
  | { type: "LOGOUT" };

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "AUTH_SUCCESS":
      return { status: "authenticated", user: action.user };
    case "TOKEN_ONLY_SUCCESS":
      return { status: "authenticated", user: state.user };
    case "AUTH_FAILURE":
    case "LOGOUT":
      return { status: "unauthenticated", user: null };
    default:
      return state;
  }
}

interface AuthContextValue extends AuthState {
  isLoading: boolean;
  login: (payload: LoginUserInput) => Promise<void>;
  register: (payload: RegisterUserInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, {
    status: "checking",
    user: null,
  });
  const isLoading = state.status === "checking";

  // Silent refresh on boot: exchanges the httpOnly refresh cookie for a
  // fresh access token so the session survives a hard reload.
  //
  // CAVEAT: /auth/refresh only returns { accessToken }, not the user
  // object — there's no documented /auth/me endpoint. So after a reload
  // we know the user IS authenticated but don't have their profile
  // (username, avatar, etc.) until they hit some endpoint that returns
  // it. Recommend adding a lightweight GET /auth/me — flagged, not
  // silently worked around.
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      try {
        const { accessToken } = await refreshRequest();
        if (cancelled) return;
        setAccessToken(accessToken);
        connectSocket();
        dispatch({ type: "TOKEN_ONLY_SUCCESS" });
      } catch {
        if (cancelled) return;
        setAccessToken(null);
        dispatch({ type: "AUTH_FAILURE" });
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  async function login(payload: LoginUserInput) {
    const { user, accessToken } = await loginRequest(payload);
    setAccessToken(accessToken);
    connectSocket();
    dispatch({ type: "AUTH_SUCCESS", user });
  }

  async function register(payload: RegisterUserInput) {
    const { user, accessToken } = await registerRequest(payload);
    setAccessToken(accessToken);
    connectSocket();
    dispatch({ type: "AUTH_SUCCESS", user });
  }

  async function logout() {
    try {
      await logoutRequest();
    } finally {
      setAccessToken(null);
      disconnectSocket();
      dispatch({ type: "LOGOUT" });
    }
  }

  const value = useMemo(
    () => ({ ...state, isLoading, login, register, logout }),
    [state, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
