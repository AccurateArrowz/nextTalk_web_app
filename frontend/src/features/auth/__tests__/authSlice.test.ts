import { describe, it, expect } from "vitest";
import authReducer, { credentialsSet, sessionRestored, authenticationFailed, loggedOut } from "../store/authSlice";
import { mockAuthUser } from "@/__tests__/mocks/data";

describe("authSlice", () => {
  it("initializes in checking state", () => {
    expect(authReducer(undefined, { type: "@@INIT" })).toEqual({
      status: "checking",
      user: null,
    });
  });

  it("sets credentials when user logs in or registers", () => {
    const user = mockAuthUser();
    expect(authReducer(undefined, credentialsSet(user))).toEqual({
      status: "authenticated",
      user,
    });
  });

  it("marks session as restored without user data", () => {
    expect(authReducer(undefined, sessionRestored())).toEqual({
      status: "authenticated",
      user: null,
    });
  });

  it("clears state on authentication failure", () => {
    const state = authReducer({ status: "authenticated", user: mockAuthUser() }, authenticationFailed());
    expect(state).toEqual({ status: "unauthenticated", user: null });
  });

  it("clears state on logout", () => {
    const state = authReducer({ status: "authenticated", user: mockAuthUser() }, loggedOut());
    expect(state).toEqual({ status: "unauthenticated", user: null });
  });
});
