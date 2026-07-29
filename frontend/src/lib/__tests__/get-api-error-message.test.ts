import { describe, it, expect } from "vitest";
import { getApiErrorMessage } from "../api/get-api-error-message";

describe("getApiErrorMessage", () => {
  const fallbackMessage = "Something went wrong";

  it("returns fallback for non-error objects", () => {
    expect(getApiErrorMessage(null, fallbackMessage)).toBe(fallbackMessage);
    expect(getApiErrorMessage(undefined, fallbackMessage)).toBe(fallbackMessage);
    expect(getApiErrorMessage("string error", fallbackMessage)).toBe(fallbackMessage);
    expect(getApiErrorMessage(123, fallbackMessage)).toBe(fallbackMessage);
  });

  it("returns fallback for objects without status property", () => {
    const error = { message: "Some error" };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe(fallbackMessage);
  });

  it("returns fallback when error.data is undefined", () => {
    const error = { status: 400 };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe(fallbackMessage);
  });

  it("returns fallback when error.data.message is undefined", () => {
    const error = { status: 400, data: {} };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe(fallbackMessage);
  });

  it("returns error message from FetchBaseQueryError", () => {
    const errorMessage = "Invalid email address";
    const error = { status: 400, data: { message: errorMessage } };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe(errorMessage);
  });

  it("returns error message for 401 status", () => {
    const errorMessage = "Unauthorized";
    const error = { status: 401, data: { message: errorMessage } };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe(errorMessage);
  });

  it("returns error message for 403 status", () => {
    const errorMessage = "Forbidden";
    const error = { status: 403, data: { message: errorMessage } };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe(errorMessage);
  });

  it("returns error message for 500 status", () => {
    const errorMessage = "Internal server error";
    const error = { status: 500, data: { message: errorMessage } };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe(errorMessage);
  });

  it("returns fallback when error.data is null", () => {
    const error = { status: 400, data: null };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe(fallbackMessage);
  });

  it("returns fallback when error.data.message is empty string", () => {
    const error = { status: 400, data: { message: "" } };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe(fallbackMessage);
  });

  it("returns error message even if it's a falsy string", () => {
    const error = { status: 400, data: { message: "0" } };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe("0");
  });

  it("handles error with additional properties in data", () => {
    const errorMessage = "Validation failed";
    const error = {
      status: 400,
      data: {
        message: errorMessage,
        errors: [{ field: "email", message: "Invalid email" }],
      },
    };
    expect(getApiErrorMessage(error, fallbackMessage)).toBe(errorMessage);
  });
});
