import { baseApi } from "@/lib/api/baseApi";
import type { PublicUser } from "../types/user.types";

interface SearchUsersResponse {
  success: true;
  data: { users: PublicUser[] };
}

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    searchUsers: builder.query<PublicUser[], string>({
      query: (q) => ({ url: "/users/search", params: { q } }),
      transformResponse: (response: SearchUsersResponse) => response.data.users,
    }),
  }),
});

export const { useSearchUsersQuery, useLazySearchUsersQuery } = usersApi;
