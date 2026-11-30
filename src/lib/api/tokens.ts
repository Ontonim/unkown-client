import { ACCESS_COOKIE, REFRESH_COOKIE, REMEMBER_COOKIE, apiBaseUrl } from "@/lib/api/config";
import { tokenResponse, type TokenSet } from "@/lib/api/schemas/account";
import { formatFailure } from "@/lib/api/decode";

/**
 * Token cookies and token refresh, without next/headers, so both the proxy
 * (which sees the request and response objects) and server actions (which use
 * cookies()) can share them.
 */

export type CookieWrite = {
  name: string;
  value: string;
  options: {
    httpOnly: true;
    secure: boolean;
    sameSite: "lax";
    path: "/";
    maxAge?: number;
  };
};

/** How long "Keep me signed in" lasts on this device. The API decides when the refresh token itself expires. */
const REMEMBER_SECONDS = 30 * 24 * 60 * 60;

/** Drop the access cookie a little before the token expires, so a request never carries a token that dies mid-flight. */
const EXPIRY_MARGIN_SECONDS = 30;

const base = (maxAge?: number): CookieWrite["options"] => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  ...(maxAge !== undefined ? { maxAge } : {}),
});

/**
 * The cookies that hold a token set. Without "remember", the refresh token is
 * a browser-session cookie: closing the browser signs the person out.
 */
export function tokenCookies(tokens: TokenSet, remember: boolean): CookieWrite[] {
  const accessSeconds = Math.max(60, tokens.expiresIn - EXPIRY_MARGIN_SECONDS);
  const writes: CookieWrite[] = [
    { name: ACCESS_COOKIE, value: tokens.accessToken, options: base(accessSeconds) },
    { name: REFRESH_COOKIE, value: tokens.refreshToken, options: base(remember ? REMEMBER_SECONDS : undefined) },
  ];
  if (remember) writes.push({ name: REMEMBER_COOKIE, value: "1", options: base(REMEMBER_SECONDS) });
  return writes;
}

/** Every cookie that makes up a session, for signing out. */
export const SESSION_COOKIES = [ACCESS_COOKIE, REFRESH_COOKIE, REMEMBER_COOKIE] as const;

export type RefreshResult =
  | { ok: true; tokens: TokenSet }
  /** rejected: the API said no (expired, revoked or reused), so the session is over. Otherwise it was a network or server hiccup. */
  | { ok: false; rejected: boolean };

/*
 * A refresh token works once: the API swaps it for a new pair and treats any
 * second use as theft, ending every session for that account. A page load can
 * fire several requests at once (the page plus link prefetches), each with the
 * same expired access cookie, so concurrent refreshes of the same token share
 * one API call, and its answer is reused for a short while afterwards.
 */
const REUSE_MS = 30_000;
const recent = new Map<string, { at: number; result: Promise<RefreshResult> }>();

export function refreshTokens(refreshToken: string): Promise<RefreshResult> {
  const now = Date.now();
  for (const [token, entry] of recent) if (now - entry.at > REUSE_MS) recent.delete(token);

  const existing = recent.get(refreshToken);
  if (existing) return existing.result;

  const result = callRefresh(refreshToken);
  recent.set(refreshToken, { at: now, result });
  // A hiccup (network, 5xx) isn't remembered: the next request may try again.
  void result.then((r) => {
    if (!r.ok && !r.rejected) recent.delete(refreshToken);
  });
  return result;
}

async function callRefresh(refreshToken: string): Promise<RefreshResult> {
  const url = apiBaseUrl();
  if (!url) return { ok: false, rejected: false };

  let res: Response;
  try {
    res = await fetch(`${url}/auth/refresh`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { ok: false, rejected: false };
  }

  // 400 (malformed token) and 401 (expired, revoked, reused) both mean this token is finished.
  if (res.status === 400 || res.status === 401 || res.status === 403) return { ok: false, rejected: true };
  if (!res.ok) return { ok: false, rejected: false };

  const decoded = tokenResponse(await res.json().catch(() => undefined));
  if (!decoded.ok) {
    console.error(`[api contract] POST /auth/refresh ${formatFailure(decoded)}`);
    return { ok: false, rejected: false };
  }
  return { ok: true, tokens: decoded.value.tokens };
}

/** Test-only: forget the shared refresh answers. */
export function __resetRefreshCache() {
  recent.clear();
}
