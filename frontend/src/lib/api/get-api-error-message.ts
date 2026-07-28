import type { FetchBaseQueryError } from "@reduxjs/toolkit/query/react";

interface ApiErrorBody {
  message?: string;
}

function isFetchBaseQueryError(error: unknown): error is FetchBaseQueryError {
  return typeof error === "object" && error !== null && "status" in error;
}

/**
 * Pulls the backend's `{ message }` out of an RTK Query error (rejected
 * value from `.unwrap()`), falling back to a generic message otherwise.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (isFetchBaseQueryError(error)) {
    const data = error.data as ApiErrorBody | undefined;
    if (data?.message) return data.message;
  }
  return fallback;
}
