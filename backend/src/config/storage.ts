import { env } from "@config/env.js";
import type { MediaCategory } from "@features/media/media.types.js";

export const storageConfig = {
  gcsProjectId: env.gcsProjectId,
  gcsClientEmail: env.gcsClientEmail,
  gcsPrivateKey: env.gcsPrivateKey,
  gcsKeyJson: env.gcsKeyJson,
  signedUrlExpirySeconds: env.gcsSignedUrlExpirySeconds,
  readUrlExpirySeconds: env.gcsReadUrlExpirySeconds,
  buckets: {
    avatar: env.gcsPublicBucket,
    "chat-attachment": env.gcsPrivateBucket
  } satisfies Record<MediaCategory, string | undefined>
};

export function getBucketForCategory(category: MediaCategory): string {
  const bucket = storageConfig.buckets[category];

  if (!bucket) {
    throw new Error(
      `No storage bucket configured for media category "${category}". Set the corresponding env var (GCS_PUBLIC_BUCKET / GCS_PRIVATE_BUCKET).`
    );
  }

  return bucket;
}
