import { describe, it, expect, beforeEach, vi } from "vitest";
import { getAccessToken, setAccessToken, onAccessTokenChange } from "../auth/token-manager";

describe("Token Manager", () => {
  beforeEach(() => {
    // Reset token state before each test
    setAccessToken(null);
  });

  describe("getAccessToken", () => {
    it("returns null initially", () => {
      expect(getAccessToken()).toBeNull();
    });

    it("returns the set token", () => {
      const token = "test-token-123";
      setAccessToken(token);
      expect(getAccessToken()).toBe(token);
    });

    it("returns null after clearing token", () => {
      setAccessToken("test-token");
      setAccessToken(null);
      expect(getAccessToken()).toBeNull();
    });
  });

  describe("setAccessToken", () => {
    it("sets a new token", () => {
      const token = "new-token";
      setAccessToken(token);
      expect(getAccessToken()).toBe(token);
    });

    it("overwrites existing token", () => {
      setAccessToken("old-token");
      setAccessToken("new-token");
      expect(getAccessToken()).toBe("new-token");
    });

    it("clears token when set to null", () => {
      setAccessToken("token");
      setAccessToken(null);
      expect(getAccessToken()).toBeNull();
    });
  });

  describe("onAccessTokenChange", () => {
    it("calls listener when token is set", () => {
      const listener = vi.fn();
      onAccessTokenChange(listener);

      setAccessToken("test-token");

      expect(listener).toHaveBeenCalledWith("test-token");
    });

    it("calls listener when token is cleared", () => {
      const listener = vi.fn();
      setAccessToken("initial-token");
      onAccessTokenChange(listener);

      setAccessToken(null);

      expect(listener).toHaveBeenCalledWith(null);
    });

    it("calls multiple listeners", () => {
      const listener1 = vi.fn();
      const listener2 = vi.fn();

      onAccessTokenChange(listener1);
      onAccessTokenChange(listener2);

      setAccessToken("test-token");

      expect(listener1).toHaveBeenCalledWith("test-token");
      expect(listener2).toHaveBeenCalledWith("test-token");
    });

    it("returns unsubscribe function", () => {
      const listener = vi.fn();
      const unsubscribe = onAccessTokenChange(listener);

      setAccessToken("token-1");
      expect(listener).toHaveBeenCalledTimes(1);

      unsubscribe();

      setAccessToken("token-2");
      expect(listener).toHaveBeenCalledTimes(1); // Still 1, not called again
    });

    it("unsubscribe function works correctly", () => {
      const listener = vi.fn();
      const unsubscribe = onAccessTokenChange(listener);

      setAccessToken("token-1");
      unsubscribe();
      setAccessToken("token-2");

      expect(listener).toHaveBeenCalledOnce();
      expect(listener).toHaveBeenCalledWith("token-1");
    });
  });
});
