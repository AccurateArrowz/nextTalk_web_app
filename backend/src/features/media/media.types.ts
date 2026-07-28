export type MediaCategory = "avatar" | "chat-attachment";

export interface MediaCategoryRule {
  allowedContentTypes: string[];
  maxFileSizeBytes: number;
}

export const MEDIA_CATEGORY_RULES: Record<MediaCategory, MediaCategoryRule> = {
  avatar: {
    allowedContentTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"],
    maxFileSizeBytes: 5 * 1024 * 1024
  },
  "chat-attachment": {
    allowedContentTypes: [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
      "audio/mpeg",
      "audio/webm",
      "audio/ogg",
      "audio/wav",
      "video/mp4",
      "video/webm",
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ],
    maxFileSizeBytes: 25 * 1024 * 1024
  }
};

export interface CreateUploadUrlInput {
  category: MediaCategory;
  contentType: string;
  fileName?: string;
  fileSize?: number;
}

export interface CreateUploadUrlResult {
  uploadUrl: string;
  method: "PUT";
  objectKey: string;
  expiresAt: string;
}

export interface CreateReadUrlResult {
  readUrl: string;
  expiresAt: string;
}
