import { vi } from "vitest";
import type {
  SignedReadUrlParams,
  SignedUploadUrlParams,
  StorageProvider
} from "@interfaces/storage-provider.interface.js";

/**
 * In-memory fake of the StorageProvider interface. Use with
 * `mockStorageProviderFactory()` (a `vi.mock` of the factory module) so
 * media-related tests never make real GCS calls, while still exercising the
 * full request/response shape the real provider returns.
 */
export function createMockStorageProvider(): StorageProvider {
  return {
    createSignedUploadUrl: vi.fn(async (params: SignedUploadUrlParams) => ({
      uploadUrl: `https://storage.example.com/upload/${params.bucket}/${params.objectKey}`,
      method: "PUT" as const,
      objectKey: params.objectKey,
      bucket: params.bucket,
      expiresAt: new Date(Date.now() + params.expiresInSeconds * 1000).toISOString()
    })),
    createSignedReadUrl: vi.fn(async (params: SignedReadUrlParams) => ({
      readUrl: `https://storage.example.com/read/${params.bucket}/${params.objectKey}`,
      objectKey: params.objectKey,
      bucket: params.bucket,
      expiresAt: new Date(Date.now() + params.expiresInSeconds * 1000).toISOString()
    }))
  };
}
