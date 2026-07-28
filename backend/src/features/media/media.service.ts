import { randomUUID } from "node:crypto";
import path from "node:path";
import { getBucketForCategory, storageConfig } from "@config/storage.js";
import { getStorageProvider } from "@features/media/providers/storage-provider.factory.js";
import { MEDIA_CATEGORY_RULES } from "@features/media/media.types.js";
import type {
  CreateReadUrlResult,
  CreateUploadUrlInput,
  CreateUploadUrlResult,
  MediaCategory
} from "@features/media/media.types.js";

function categoryFromObjectKey(objectKey: string): MediaCategory {
  const category = objectKey.split("/")[0];
  if (!category || !(category in MEDIA_CATEGORY_RULES)) {
    const error = new Error(`Cannot resolve a storage category from objectKey "${objectKey}"`);
    (error as Error & { statusCode?: number }).statusCode = 400;
    throw error;
  }
  return category as MediaCategory;
}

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

  /**
   * Issues a short-lived signed GET URL for an already-uploaded object.
   * Callers are responsible for authorizing the requesting user against
   * whatever resource (message, profile, ...) references the objectKey
   * before calling this — this method only knows about storage, not access
   * control.
   */
  async createReadUrl(objectKey: string): Promise<CreateReadUrlResult> {
    const category = categoryFromObjectKey(objectKey);
    const bucket = getBucketForCategory(category);

    const signedUrl = await getStorageProvider().createSignedReadUrl({
      bucket,
      objectKey,
      expiresInSeconds: storageConfig.readUrlExpirySeconds
    });

    return {
      readUrl: signedUrl.readUrl,
      expiresAt: signedUrl.expiresAt
    };
  }
}

export const mediaService = new MediaService();
