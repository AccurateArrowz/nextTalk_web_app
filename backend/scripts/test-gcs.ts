/**
 * One-off manual check that GCS credentials in .env are valid: builds the
 * storage provider and asks it to create a real signed upload URL against
 * the public bucket. Doesn't upload anything — just proves the credentials
 * authenticate and are allowed to sign a URL for that bucket.
 *
 * Usage: npx tsx scripts/test-gcs.ts
 */
import { getStorageProvider } from "@features/media/providers/storage-provider.factory.js";
import { getBucketForCategory } from "@config/storage.js";

async function main() {
  const bucket = getBucketForCategory("avatar");
  console.log(`Requesting a signed upload URL for bucket "${bucket}"...`);

  const provider = getStorageProvider();
  const result = await provider.createSignedUploadUrl({
    bucket,
    objectKey: `_gcs-credential-test/${Date.now()}.txt`,
    contentType: "text/plain",
    expiresInSeconds: 60
  });

  console.log("Success — credentials are valid. Signed URL details:");
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error("GCS credential check FAILED:");
  console.error(error);
  process.exit(1);
});
