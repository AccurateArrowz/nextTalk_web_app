import { storageConfig } from "@config/storage.js";
import type { StorageProvider } from "@interfaces/storage-provider.interface.js";
import { GcsStorageProvider } from "@features/media/providers/gcs-storage.provider.js";

let cachedProvider: StorageProvider | undefined;

/**
 * Returns the configured StorageProvider implementation. Kept behind a
 * factory (rather than instantiated eagerly at import time) so the app can
 * boot without cloud storage credentials configured, and so swapping the
 * backing provider only means changing this function.
 */
export function getStorageProvider(): StorageProvider {
  if (!cachedProvider) {
    cachedProvider = new GcsStorageProvider({
      projectId: storageConfig.gcsProjectId,
      keyFilename: storageConfig.gcsKeyFilename
    });
  }

  return cachedProvider;
}
