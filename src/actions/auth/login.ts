"use server";

import { universalApi } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { errors, invalid } from "@/lib/api/errors";
import { clearSession, readRefreshToken, saveTokens } from "@/lib/api/cookies";
import { either, map } from "@/lib/api/decode";
import { tokenResponse } from "@/lib/api/schemas/account";
import { loginChallenge } from "@/lib/api/schemas/notifications";
import type { LoginChallenge } from "@/types/account";
import type { ActionResult } from "@/types/shared";
import type { LoginInput, User } from "@/types/auth";
import { isFilled, isOtp } from "@/lib/utils/validation";

/**
 * Sign-in and sign-out. Sign-in is a username or mobile number, and a password; when two-step
 * sign-in is on, the API answers with a challenge instead of tokens and the
 * investor types the SMS code (verifyLoginCode). The tokens are kept in
 * HttpOnly cookies (src/lib/api/cookies.ts).
 */

/** The login answer: tokens, or a code to ask for (endpoint 59). */
const loginAnswer = either(
  map(loginChallenge, (challenge) => ({ challenge })),
  map(tokenResponse, (session) => ({ session })),
);

/** Plain-English messages for the sign-in code. */
const codeMessages: Record<string, string> = {
  invalid_otp: "That code isn't right. Check the text message and try again.",
  otp_invalid: "That code isn't right. Check the text message and try again.",
  otp_expired: "That code has expired. Go back and sign in again to get a new one.",
  challenge_expired: "That took too long. Go back and sign in again to get a new code.",
};

/** Signs in. Answers the user, or a challenge when the account needs a code too. */
export async function signIn(input: LoginInput): Promise<ActionResult<User | LoginChallenge>> {
  const fields: Record<string, string> = {};
  if (!isFilled(input?.username)) fields.username = "Enter your username or mobile number.";
  if (!isFilled(input?.password)) fields.password = "Enter your password.";
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };

  const res = checked(
    await universalApi({
      endpoint: "/auth/login",
      method: "POST",
      // role: this is the investor app, so only investor (USER) accounts may sign in here.
      // `identifier`: a username or a mobile number; the API tells them apart and normalises the number.
      data: { identifier: input.username.trim().toLowerCase(), password: input.password, role: "USER" },
    }),
    loginAnswer,
    "POST /auth/login",
  );

  if (!res.ok) {
    const { code } = res.error;
    // One message whether the username, number or password was wrong, as the API intends.
    if (code === "invalid_credentials") {
      return { ok: false, error: { ...res.error, message: "Those details don't match. Check your username or mobile number and password." } };
    }
    if (code === "otp_required") {
      return { ok: false, error: { ...res.error, message: "This account's phone number isn't confirmed yet. Register again with the same username and number to get a new code." } };
    }
    if (code === "account_suspended") {
      return { ok: false, error: { ...res.error, message: "This account is suspended. Please contact support." } };
    }
    return { ok: false, error: res.error };
  }

  if ("challenge" in res.data) return { ok: true, data: res.data.challenge };
  await saveTokens(res.data.session.tokens, input.remember === true);
  return { ok: true, data: res.data.session.user };
}

/** 59. Finishes a two-step sign-in with the SMS code. */
export async function verifyLoginCode(challengeId: string, code: string, remember: boolean): Promise<ActionResult<User>> {
  if (!isFilled(challengeId) || challengeId.length > 200) return { ok: false, error: invalid({ code: "Go back and sign in again." }) };
  if (!isOtp(code)) return { ok: false, error: invalid({ code: "Enter the 6-digit code from the text message." }) };
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };

  const res = checked(
    await universalApi({ endpoint: "/auth/login/2fa", method: "POST", data: { challengeId, code } }),
    tokenResponse,
    "POST /auth/login/2fa",
  );
  if (!res.ok) {
    const message = codeMessages[res.error.code];
    return { ok: false, error: message ? { ...res.error, message } : res.error };
  }
  await saveTokens(res.data.tokens, remember === true);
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
