import { cookies } from "next/headers";
import { ACCESS_COOKIE, PENDING_MOBILE_COOKIE, REFRESH_COOKIE } from "@/lib/api/config";
import type { TokenSet } from "@/lib/api/schemas/account";
import { SESSION_COOKIES, tokenCookies } from "@/lib/api/tokens";

/**
 * The website talks to the API from the server (server actions and server
 * components), so the API's tokens never reach the browser's scripts. They
 * live in HttpOnly cookies on the website's own domain; universalApi turns the
 * access token into an `Authorization: Bearer` header, and the proxy swaps an
 * expired access token for a new one (src/proxy.ts).
 *
 * Reading works anywhere on the server; writing only inside server actions
 * and route handlers.
 */

/** The access token, or null when nobody is signed in (or it has just expired; the proxy renews it). */
export async function readSession(): Promise<string | null> {
  return (await cookies()).get(ACCESS_COOKIE)?.value ?? null;
}

export async function readRefreshToken(): Promise<string | null> {
  return (await cookies()).get(REFRESH_COOKIE)?.value ?? null;
}

/** Keeps a new token set after sign-in or phone verification. */
export async function saveTokens(tokens: TokenSet, remember: boolean) {
  const jar = await cookies();
  for (const { name, value, options } of tokenCookies(tokens, remember)) jar.set(name, value, options);
}

export async function clearSession() {
  const jar = await cookies();
  for (const name of SESSION_COOKIES) jar.delete(name);
}

/* ----------------------------------------------------------------------------
 * The registration waiting for its phone code
 * ------------------------------------------------------------------------- */

/** Long enough for a resend or two; the code itself lasts 5 minutes. */
const PENDING_SECONDS = 30 * 60;

export async function savePendingMobile(mobile: string) {
  (await cookies()).set(PENDING_MOBILE_COOKIE, mobile, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PENDING_SECONDS,
  });
}

export async function readPendingMobile(): Promise<string | null> {
  return (await cookies()).get(PENDING_MOBILE_COOKIE)?.value ?? null;
}

export async function clearPendingMobile() {
  (await cookies()).delete(PENDING_MOBILE_COOKIE);
}
