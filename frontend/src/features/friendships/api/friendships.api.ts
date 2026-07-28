import { baseApi } from "@/lib/api/baseApi";
import type { FriendProfile, Friendship } from "../types/friendship.types";

interface FriendsResponse {
  success: true;
  data: { friends: FriendProfile[] };
}

interface SendRequestResponse {
  success: true;
  data: { friendship: Friendship };
}

export const friendshipsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getFriends: builder.query<FriendProfile[], void>({
      query: () => "/friends",
      transformResponse: (response: FriendsResponse) => response.data.friends,
      providesTags: ["Friendship"],
    }),
    sendFriendRequest: builder.mutation<Friendship, string>({
      query: (recipientId) => ({
        url: "/friends/request",
        method: "POST",
        body: { recipientId },
      }),
      transformResponse: (response: SendRequestResponse) => response.data.friendship,
      invalidatesTags: ["Friendship"],
    }),
  }),
});

export const { useGetFriendsQuery, useSendFriendRequestMutation } = friendshipsApi;
