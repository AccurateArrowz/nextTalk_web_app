import type { LoginUserInput, RegisterUserInput } from "@nexttalk/shared";
import { baseApi } from "@/lib/api/baseApi";
import { setAccessToken } from "@/lib/auth/token-manager";
import { connectSocket, disconnectSocket } from "@/lib/socket/socket-client";
import { authenticationFailed, credentialsSet, loggedOut, sessionRestored } from "../store/authSlice";
import type { AuthResponse, AuthUser } from "../types/auth.types";

/**
 * All backend endpoints wrap their payload in `{ success, data, message }`
 * (see backend `sendSuccess`). `fetchBaseQuery` returns that envelope as-is,
 * so every endpoint below needs a `transformResponse` to unwrap `data` —
 * otherwise fields like `accessToken`/`user` are read one level too shallow
 * and come back `undefined` (see `conversations.api.ts` for the same pattern).
 */
interface ApiEnvelope<T> {
  success: true;
  data: T;
  message?: string;
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation<AuthResponse, RegisterUserInput>({
      query: (payload) => ({ url: "/auth/register", method: "POST", body: payload }),
      transformResponse: (response: ApiEnvelope<{ user: AuthUser; accessToken: string }>) => ({
        user: response.data.user,
        accessToken: response.data.accessToken,
        message: response.message ?? "",
      }),
      async onQueryStarted(_payload, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        setAccessToken(data.accessToken);
        connectSocket();
        dispatch(credentialsSet(data.user));
      },
    }),

    login: builder.mutation<AuthResponse, LoginUserInput>({
      query: (payload) => ({ url: "/auth/login", method: "POST", body: payload }),
      transformResponse: (response: ApiEnvelope<{ user: AuthUser; accessToken: string }>) => ({
        user: response.data.user,
        accessToken: response.data.accessToken,
        message: response.message ?? "",
      }),
      async onQueryStarted(_payload, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        setAccessToken(data.accessToken);
        connectSocket();
        dispatch(credentialsSet(data.user));
      },
    }),

    /**
     * Uses the httpOnly refresh cookie; no body needed. Called silently on
     * app boot to exchange the cookie for a fresh access token.
     *
     * After refresh succeeds, we fetch the user profile via getMe to restore
     * the user's data after a hard reload. The access token is set in memory
     * before getMe is dispatched, so the baseQuery's prepareHeaders will
     * automatically include it in the getMe request.
     */
    refresh: builder.mutation<{ accessToken: string }, void>({
      query: () => ({ url: "/auth/refresh", method: "POST" }),
      transformResponse: (response: ApiEnvelope<{ user: AuthUser; accessToken: string }>) => ({
        accessToken: response.data.accessToken,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          setAccessToken(data.accessToken);
          connectSocket();
          dispatch(sessionRestored());
          // Fetch user profile after refresh succeeds and token is in memory
          dispatch(authApi.endpoints.getMe.initiate());
        } catch {
          setAccessToken(null);
          dispatch(authenticationFailed());
        }
      },
    }),

    /**
     * Fetches the current authenticated user's profile. Used on app boot
     * after refresh to restore user data after a hard reload.
     *
     * This query requires authentication. The access token is automatically
     * included via the baseQuery's prepareHeaders, which calls getAccessToken().
     */
    getMe: builder.query<{ user: AuthUser }, void>({
      query: () => ({ url: "/users/me", method: "GET" }),
      transformResponse: (response: ApiEnvelope<{ user: AuthUser }>) => ({
        user: response.data.user,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(credentialsSet(data.user));
        } catch {
          // If getMe fails, user is still authenticated but without profile.
          // This is acceptable — the user can still use the app and will have
          // their profile restored when they navigate to a page that fetches it.
        }
      },
    }),

    updateMe: builder.mutation<{ user: AuthUser }, FormData>({
      query: (formData) => ({ url: "/users/me", method: "PATCH", body: formData }),
      transformResponse: (response: ApiEnvelope<{ user: AuthUser }>) => ({
        user: response.data.user,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(credentialsSet(data.user));
        } catch {}
      },
    }),

    logout: builder.mutation<void, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          setAccessToken(null);
          disconnectSocket();
          dispatch(loggedOut());
          dispatch(baseApi.util.resetApiState());
        }
      },
    }),
  }),
});

export const { useRegisterMutation, useLoginMutation, useRefreshMutation, useLogoutMutation, useGetMeQuery, useUpdateMeMutation } = authApi;
