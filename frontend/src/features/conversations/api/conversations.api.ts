import { baseApi } from "@/lib/api/baseApi";
import type { Conversation, ConversationMessage, MessageMedia } from "../types/conversation.types";

interface ConversationsListResponse {
  success: true;
  data: { conversations: Conversation[] };
}

interface MessagesResponse {
  success: true;
  data: { messages: ConversationMessage[]; hasMore: boolean };
}

interface SendMessageResponse {
  success: true;
  data: { message: ConversationMessage };
}

interface CreateConversationResponse {
  success: true;
  data: { conversation: Conversation };
}

const CONVERSATIONS_LIST_TAG = { type: "Conversation" as const, id: "LIST" };

export const conversationsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getConversations: builder.query<Conversation[], void>({
      query: () => "/conversations",
      transformResponse: (response: ConversationsListResponse) => response.data.conversations,
      providesTags: (result) =>
        result
          ? [...result.map((conversation) => ({ type: "Conversation" as const, id: conversation.id })), CONVERSATIONS_LIST_TAG]
          : [CONVERSATIONS_LIST_TAG],
    }),
    getMessages: builder.query<{ messages: ConversationMessage[]; hasMore: boolean }, string>({
      query: (conversationId) => `/conversations/${conversationId}/messages`,
      transformResponse: (response: MessagesResponse) => response.data,
      providesTags: (result, _, conversationId) =>
        result ? [{ type: "Message" as const, id: conversationId }] : [],
    }),
    sendMessage: builder.mutation<
      ConversationMessage,
      {
        conversationId: string;
        content?: string;
        type?: ConversationMessage["type"];
        media?: MessageMedia;
      }
    >({
      query: ({ conversationId, content, type = "text", media }) => ({
        url: `/conversations/${conversationId}/messages`,
        method: "POST",
        body: { content, type, media },
      }),
      transformResponse: (response: SendMessageResponse) => response.data.message,
      invalidatesTags: (result, _, { conversationId }) =>
        result ? [{ type: "Message" as const, id: conversationId }] : [],
    }),
    createConversation: builder.mutation<
      Conversation,
      | { type: "direct"; targetUserId: string }
      | { type: "group"; name: string; participantIds: string[]; allowHistoryForNewMembers?: boolean }
    >({
      query: (body) => ({ url: "/conversations", method: "POST", body }),
      transformResponse: (response: CreateConversationResponse) => response.data.conversation,
      invalidatesTags: [CONVERSATIONS_LIST_TAG],
    }),
  }),
});

export const {
  useGetConversationsQuery,
  useGetMessagesQuery,
  useSendMessageMutation,
  useCreateConversationMutation,
} = conversationsApi;
