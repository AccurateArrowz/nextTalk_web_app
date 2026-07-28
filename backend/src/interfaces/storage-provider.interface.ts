/**
 * Abstraction over a cloud object storage provider (GCS, S3, etc.).
 * Feature/service code should depend on this interface instead of any
 * specific cloud SDK so the storage backend can be swapped without
 * touching business logic.
 */
export interface SignedUploadUrlParams {
  bucket: string;
  objectKey: string;
  contentType: string;
  expiresInSeconds: number;
}

export interface SignedUploadUrlResult {
  uploadUrl: string;
  method: "PUT";
  objectKey: string;
  bucket: string;
  expiresAt: string;
}

export interface SignedReadUrlParams {
  bucket: string;
  objectKey: string;
  expiresInSeconds: number;
}

export interface SignedReadUrlResult {
  readUrl: string;
  objectKey: string;
  bucket: string;
  expiresAt: string;
}

export interface StorageProvider {
  createSignedUploadUrl(params: SignedUploadUrlParams): Promise<SignedUploadUrlResult>;
  createSignedReadUrl(params: SignedReadUrlParams): Promise<SignedReadUrlResult>;
}
