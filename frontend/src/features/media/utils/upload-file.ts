import type { CreateUploadUrlResponse } from "@/features/media/types/media.types";

export interface UploadedFileResult {
  objectKey: string;
  sizeBytes: number;
}

export async function uploadFileToSignedUrl(
  file: File | Blob,
  contentType: string,
  upload: CreateUploadUrlResponse
): Promise<UploadedFileResult> {
  const response = await fetch(upload.uploadUrl, {
    method: upload.method,
    headers: {
      "Content-Type": contentType,
    },
    body: file,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "Upload failed");
    throw new Error(text);
  }

  return {
    objectKey: upload.objectKey,
    sizeBytes: file.size,
  };
}
