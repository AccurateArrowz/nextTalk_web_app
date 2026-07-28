import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUser } from "../types/auth.types";

export type AuthStatus = "checking" | "authenticated" | "unauthenticated";

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
}

const initialState: AuthState = {
  status: "checking",
  user: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    /** Login / register — server returns both the user profile and a token. */
    credentialsSet(state, action: PayloadAction<AuthUser>) {
      state.status = "authenticated";
      state.user = action.payload;
    },
    /**
     * Silent refresh only returns a token, not the user — see note in
     * auth.api.ts. Keeps whatever user we already had in memory (if any).
     */
    sessionRestored(state) {
      state.status = "authenticated";
    },
    authenticationFailed(state) {
      state.status = "unauthenticated";
      state.user = null;
    },
    loggedOut(state) {
      state.status = "unauthenticated";
      state.user = null;
    },
  },
});

export const { credentialsSet, sessionRestored, authenticationFailed, loggedOut } = authSlice.actions;
export default authSlice.reducer;
