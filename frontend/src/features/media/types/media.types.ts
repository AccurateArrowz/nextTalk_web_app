export type MediaCategory = "avatar" | "chat-attachment";

export interface CreateUploadUrlRequest {
  category: MediaCategory;
  contentType: string;
  fileName?: string;
  fileSize?: number;
}

export interface CreateUploadUrlResponse {
  uploadUrl: string;
  method: "PUT";
  objectKey: string;
  expiresAt: string;
}

export interface MediaReadUrlResponse {
  readUrl: string;
  expiresAt: string;
}
