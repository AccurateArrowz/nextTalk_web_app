import { storageConfig } from "@config/storage.js";
import type { StorageProvider } from "@interfaces/storage-provider.interface.js";
import { GcsStorageProvider } from "@features/media/providers/gcs-storage.provider.js";

let cachedProvider: StorageProvider | undefined;

/**
 * Builds the GCS credentials object from whichever env vars are set.
 *
 * Preferred: GCS_CLIENT_EMAIL + GCS_PRIVATE_KEY (copy those two fields
 * straight out of the service account JSON key — easier to set one at a
 * time than a single-line blob). Falls back to GOOGLE_CLOUD_KEY_JSON (the
 * full key file contents as one string) if the individual fields aren't set.
 */
function parseCredentials(): Record<string, unknown> | undefined {
  if (storageConfig.gcsClientEmail && storageConfig.gcsPrivateKey) {
    return {
      client_email: storageConfig.gcsClientEmail,
      // Env vars can't hold real newlines, so the key is usually pasted with
      // literal "\n" escape sequences — turn those back into real newlines.
      private_key: storageConfig.gcsPrivateKey.replace(/\\n/g, "\n")
    };
  }

  if (!storageConfig.gcsKeyJson) {
    return undefined;
  }

  try {
    return JSON.parse(storageConfig.gcsKeyJson);
  } catch {
    throw new Error(
      "GOOGLE_CLOUD_KEY_JSON is not valid JSON. Set it to the full contents of your GCP service account key file."
    );
  }
}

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
      credentials: parseCredentials()
    });
  }

  return cachedProvider;
}
