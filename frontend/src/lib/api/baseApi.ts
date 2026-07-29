import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import { disconnectSocket } from "@/lib/socket/socket-client";
import { getAccessToken, setAccessToken } from "@/lib/auth/token-manager";

// const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";
const BASE_URL = "http://localhost:8000/api/v1";


/**
 * Same responsibility as the old axios instance: attach the in-memory access
 * token to every request, and send the httpOnly refresh cookie along with it.
 */
const rawBaseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  credentials: "include",
  prepareHeaders: (headers) => {
    const token = getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  },
});

function isAuthEndpoint(args: string | FetchArgs): boolean {
  const url = typeof args === "string" ? args : args.url;
  return url.includes("/auth/");
}

// A single in-flight refresh shared by every query that hits a 401 at the
// same time — equivalent to the axios interceptor's isRefreshing/queue pair.
let refreshPromise: Promise<string | null> | null = null;

/**
 * Wraps fetchBaseQuery with the same silent 401-refresh behavior the axios
 * client used to provide: on a 401 (for a non-auth endpoint) it refreshes
 * the access token once, then retries the original request.
 */
const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status === 401 && !isAuthEndpoint(args)) {
    refreshPromise ??= (async () => {
      const refreshResult = await rawBaseQuery(
        { url: "/auth/refresh", method: "POST" },
        api,
        extraOptions,
      );
      if (refreshResult.data) {
        // Backend responses are wrapped as `{ success, data, message }`
        // (see `sendSuccess`); unwrap `data` to get the actual payload.
        const { accessToken } = (refreshResult.data as { data: { accessToken: string } }).data;
        setAccessToken(accessToken);
        return accessToken;
      }
      setAccessToken(null);
      disconnectSocket();
      return null;
    })().finally(() => {
      refreshPromise = null;
    });

    const token = await refreshPromise;
    if (token) {
      result = await rawBaseQuery(args, api, extraOptions);
    }
  }

  return result;
};

/**
 * Single RTK Query API instance for the whole app. Every feature injects its
 * endpoints into this one so they share the cache, tag types, and reauth
 * logic — mirrors how every feature used to import the one shared axios
 * instance.
 */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["Conversation", "Message", "Friendship", "Admin"],
  endpoints: () => ({}),
});
