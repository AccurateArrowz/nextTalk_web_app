/**
 * Holds the access token in memory only (module-scoped variable).
 *
 * Deliberately NOT using localStorage/sessionStorage: an XSS payload can
 * read storage synchronously, but it can't reach a variable that only
 * lives in this module's closure without also compromising the running
 * page (at which point storage wasn't your weak point anyway). The
 * tradeoff is that a hard refresh loses the token — that's handled by
 * a silent refresh against the httpOnly refresh cookie on app boot
 * (see AuthContext).
 */

type TokenListener = (token: string | null) => void;

let accessToken: string | null = null;
const listeners = new Set<TokenListener>();

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
  listeners.forEach((listener) => listener(token));
}

/** Subscribe to token changes (used by the socket client to reconnect with a fresh token). */
export function onAccessTokenChange(listener: TokenListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
