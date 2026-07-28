import { Storage } from "@google-cloud/storage";
import type {
  SignedReadUrlParams,
  SignedReadUrlResult,
  SignedUploadUrlParams,
  SignedUploadUrlResult,
  StorageProvider
} from "@interfaces/storage-provider.interface.js";

export class GcsStorageProvider implements StorageProvider {
  private readonly storage: Storage;

  constructor(options: { projectId?: string; credentials?: Record<string, unknown> }) {
    this.storage = new Storage({
      projectId: options.projectId,
      credentials: options.credentials
    });
  }

  async createSignedUploadUrl(params: SignedUploadUrlParams): Promise<SignedUploadUrlResult> {
    const expiresAt = Date.now() + params.expiresInSeconds * 1000;

    const [uploadUrl] = await this.storage
      .bucket(params.bucket)
      .file(params.objectKey)
      .getSignedUrl({
        version: "v4",
        action: "write",
        expires: expiresAt,
        contentType: params.contentType
      });

    return {
      uploadUrl,
      method: "PUT",
      objectKey: params.objectKey,
      bucket: params.bucket,
      expiresAt: new Date(expiresAt).toISOString()
    };
  }

  async createSignedReadUrl(params: SignedReadUrlParams): Promise<SignedReadUrlResult> {
    const expiresAt = Date.now() + params.expiresInSeconds * 1000;

    const [readUrl] = await this.storage
      .bucket(params.bucket)
      .file(params.objectKey)
      .getSignedUrl({
        version: "v4",
        action: "read",
        expires: expiresAt
      });

    return {
      readUrl,
      objectKey: params.objectKey,
      bucket: params.bucket,
      expiresAt: new Date(expiresAt).toISOString()
    };
  }
}
