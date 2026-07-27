import { randomUUID } from "node:crypto";
import path from "node:path";
import { getBucketForCategory, storageConfig } from "@config/storage.js";
import { getStorageProvider } from "@features/media/providers/storage-provider.factory.js";
import { MEDIA_CATEGORY_RULES } from "@features/media/media.types.js";
import type { CreateUploadUrlInput, CreateUploadUrlResult } from "@features/media/media.types.js";

function sanitizeFileName(fileName: string): string {
  const extension = path.extname(fileName);
  return extension.toLowerCase().replace(/[^a-z0-9.]/g, "");
}

function buildObjectKey(userId: string, input: CreateUploadUrlInput): string {
  const extension = input.fileName ? sanitizeFileName(input.fileName) : "";
  return `${input.category}/${userId}/${randomUUID()}${extension}`;
}

class MediaService {
  async createUploadUrl(userId: string, input: CreateUploadUrlInput): Promise<CreateUploadUrlResult> {
    const rules = MEDIA_CATEGORY_RULES[input.category];

    if (!rules.allowedContentTypes.includes(input.contentType)) {
      const error = new Error(
        `contentType "${input.contentType}" is not allowed for category "${input.category}"`
      );
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }

    if (input.fileSize !== undefined && input.fileSize > rules.maxFileSizeBytes) {
      const error = new Error(
        `fileSize exceeds the ${rules.maxFileSizeBytes} byte limit for category "${input.category}"`
      );
      (error as Error & { statusCode?: number }).statusCode = 400;
      throw error;
    }

    const bucket = getBucketForCategory(input.category);
    const objectKey = buildObjectKey(userId, input);

    const signedUrl = await getStorageProvider().createSignedUploadUrl({
      bucket,
      objectKey,
      contentType: input.contentType,
      expiresInSeconds: storageConfig.signedUrlExpirySeconds
    });

    return {
      uploadUrl: signedUrl.uploadUrl,
      method: signedUrl.method,
      objectKey: signedUrl.objectKey,
      expiresAt: signedUrl.expiresAt
    };
  }
}

export const mediaService = new MediaService();
