import { useState, useCallback } from "react";
import { useCreateUploadUrlMutation } from "@/features/media/api/media.api";
import { useSendMessageMutation } from "@/features/conversations/api/conversations.api";
import { uploadFileToSignedUrl } from "@/features/media/utils/upload-file";
import type { ConversationMessage, MessageMedia, MessageType } from "@/features/conversations/types/conversation.types";

export interface UseSendMediaMessageOptions {
  conversationId: string;
  onError?: (message: string) => void;
}

export interface SendMediaMessageState {
  isUploading: boolean;
  progress: number;
  sendMediaMessage: (
    file: File | Blob,
    options: { type: MessageType; contentType: string; fileName?: string; content?: string }
  ) => Promise<ConversationMessage | undefined>;
}

const CATEGORY_RULES = {
  maxFileSizeBytes: 25 * 1024 * 1024,
};

function messageTypeFromMimeType(mimeType: string): MessageType {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("audio/")) return "audio";
  return "file";
}

export function useSendMediaMessage({ conversationId, onError }: UseSendMediaMessageOptions): SendMediaMessageState {
  const [createUploadUrl] = useCreateUploadUrlMutation();
  const [sendMessage] = useSendMessageMutation();
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const sendMediaMessage = useCallback(
    async (
      file: File | Blob,
      options: { type?: MessageType; contentType: string; fileName?: string; content?: string }
    ): Promise<ConversationMessage | undefined> => {
      if (file.size > CATEGORY_RULES.maxFileSizeBytes) {
        onError?.("File is too large. Maximum size is 25 MB.");
        return undefined;
      }

      const contentType = options.contentType;
      const type = options.type ?? messageTypeFromMimeType(contentType);
      if (type === "video") {
        onError?.("Video uploads are not supported yet.");
        return undefined;
      }

      setIsUploading(true);
      setProgress(0);

      try {
        const upload = await createUploadUrl({
          category: "chat-attachment",
          contentType,
          fileName: options.fileName,
          fileSize: file.size,
        }).unwrap();

        setProgress(50);
        const uploaded = await uploadFileToSignedUrl(file, contentType, upload);
        setProgress(90);

        const media: MessageMedia = {
          url: uploaded.objectKey,
          mimeType: contentType,
          sizeBytes: uploaded.sizeBytes,
        };

        const sent = await sendMessage({
          conversationId,
          content: options.content,
          type,
          media,
        }).unwrap();

        setProgress(100);
        return sent;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to send media";
        onError?.(message);
        return undefined;
      } finally {
        setIsUploading(false);
        setProgress(0);
      }
    },
    [conversationId, createUploadUrl, sendMessage, onError]
  );

  return { isUploading, progress, sendMediaMessage };
}
