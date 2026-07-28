import { baseApi } from "@/lib/api/baseApi";
import type {
  CreateUploadUrlRequest,
  CreateUploadUrlResponse,
  MediaReadUrlResponse,
} from "@/features/media/types/media.types";

interface UploadUrlEnvelope {
  success: true;
  data: CreateUploadUrlResponse;
  message?: string;
}

interface ReadUrlEnvelope {
  success: true;
  data: MediaReadUrlResponse;
  message?: string;
}

export const mediaApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createUploadUrl: builder.mutation<CreateUploadUrlResponse, CreateUploadUrlRequest>({
      query: (body) => ({
        url: "/media/upload-url",
        method: "POST",
        body,
      }),
      transformResponse: (response: UploadUrlEnvelope) => response.data,
    }),
    getMessageMediaUrl: builder.query<MediaReadUrlResponse, { conversationId: string; messageId: string }>({
      query: ({ conversationId, messageId }) =>
        `/conversations/${conversationId}/messages/${messageId}/media-url`,
      transformResponse: (response: ReadUrlEnvelope) => response.data,
    }),
  }),
});

export const { useCreateUploadUrlMutation, useGetMessageMediaUrlQuery, useLazyGetMessageMediaUrlQuery } = mediaApi;
