import { baseApi } from "@/lib/api/baseApi";
import type {
  AdminUser,
  AdminUsersPagination,
  CreateAdminUserInput,
  UpdateAdminUserInput,
  BroadcastInput,
  BroadcastMessage,
} from "../types/admin.types";

interface ApiEnvelope<T> {
  success: true;
  data: T;
  message?: string;
}

interface ListAdminUsersResponse {
  success: true;
  data: AdminUser[];
  pagination: AdminUsersPagination;
}

const ADMIN_LIST_TAG = { type: "Admin" as const, id: "LIST" };

export const adminApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAdminUsers: builder.query<
      { users: AdminUser[]; pagination: AdminUsersPagination },
      { search?: string; page?: number; limit?: number }
    >({
      query: ({ search, page = 1, limit = 50 }) => ({
        url: "/admin/users",
        params: { search, page, limit },
      }),
      transformResponse: (response: ListAdminUsersResponse) => ({
        users: response.data,
        pagination: response.pagination,
      }),
      providesTags: (result) =>
        result
          ? [
              ...result.users.map((user) => ({ type: "Admin" as const, id: user.id })),
              ADMIN_LIST_TAG,
            ]
          : [ADMIN_LIST_TAG],
    }),
    createAdminUser: builder.mutation<AdminUser, CreateAdminUserInput>({
      query: (body) => ({ url: "/admin/users", method: "POST", body }),
      transformResponse: (response: ApiEnvelope<AdminUser>) => response.data,
      invalidatesTags: [ADMIN_LIST_TAG],
    }),
    updateAdminUser: builder.mutation<AdminUser, UpdateAdminUserInput>({
      query: ({ id, ...body }) => ({
        url: `/admin/users/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: (response: ApiEnvelope<AdminUser>) => response.data,
      invalidatesTags: (result) =>
        result
          ? [
              { type: "Admin", id: result.id },
              { type: "Admin", id: "LIST" },
            ]
          : [{ type: "Admin", id: "LIST" }],
    }),
    broadcastMessage: builder.mutation<BroadcastMessage, BroadcastInput>({
      query: (body) => ({ url: "/admin/broadcast", method: "POST", body }),
      transformResponse: (response: ApiEnvelope<BroadcastMessage>) => response.data,
    }),
  }),
});

export const {
  useGetAdminUsersQuery,
  useLazyGetAdminUsersQuery,
  useCreateAdminUserMutation,
  useUpdateAdminUserMutation,
  useBroadcastMessageMutation,
} = adminApi;
