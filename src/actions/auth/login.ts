"use server";

import { universalApi } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { invalid } from "@/lib/api/errors";
import { clearSession, readRefreshToken, saveTokens } from "@/lib/api/cookies";
import { tokenResponse } from "@/lib/api/schemas/account";
import type { ActionResult } from "@/types/shared";
import type { LoginInput, User } from "@/types/auth";
import { isFilled } from "@/lib/utils/validation";

/**
 * Sign-in and sign-out. Sign-in is one step (username and password); the
 * tokens the API returns are kept in HttpOnly cookies (src/lib/api/cookies.ts).
 */

export async function signIn(input: LoginInput): Promise<ActionResult<User>> {
  const fields: Record<string, string> = {};
  if (!isFilled(input?.username)) fields.username = "Enter your username.";
  if (!isFilled(input?.password)) fields.password = "Enter your password.";
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };

  const res = checked(
    await universalApi({
      endpoint: "/auth/login",
      method: "POST",
      // role: this is the investor app, so only investor (USER) accounts may sign in here.
      data: { username: input.username.trim().toLowerCase(), password: input.password, role: "USER" },
    }),
    tokenResponse,
    "POST /auth/login",
  );

  if (!res.ok) {
    const { code } = res.error;
    // One message whether the username or the password was wrong, as the API intends.
    if (code === "invalid_credentials") {
      return { ok: false, error: { ...res.error, message: "That username and password don't match. Check them and try again." } };
    }
    if (code === "otp_required") {
      return { ok: false, error: { ...res.error, message: "This account's phone number isn't confirmed yet. Register again with the same username and number to get a new code." } };
    }
    if (code === "account_suspended") {
      return { ok: false, error: { ...res.error, message: "This account is suspended. Please contact support." } };
    }
    return { ok: false, error: res.error };
  }

  await saveTokens(res.data.tokens, input.remember === true);
  return { ok: true, data: res.data.user };
}

export async function signOut(): Promise<ActionResult<null>> {
  const refreshToken = await readRefreshToken();
  if (isApiConfigured() && refreshToken) {
    // Clear the local cookies even if the API call fails: the user asked to leave.
    await universalApi<null>({ endpoint: "/auth/logout", method: "POST", data: { refreshToken } });
  }
  await clearSession();
  return { ok: true, data: null };
}
