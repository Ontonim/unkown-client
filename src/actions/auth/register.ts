"use server";

import { universalApi } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { integer, map, nullable, object, string, withDefault } from "@/lib/api/decode";
import { invalid } from "@/lib/api/errors";
import { clearPendingMobile, readPendingMobile, savePendingMobile, saveTokens } from "@/lib/api/cookies";
import { tokenResponse } from "@/lib/api/schemas/account";
import { availability } from "@/lib/api/schemas/availability";
import type { ActionResult, ApiError, Availability } from "@/types/shared";
import type { PhoneChallenge, RegisterInput, RegisterResponse, User } from "@/types/auth";
import { toMobileE164 } from "@/lib/utils/phone";
import { isFilled, isOtp, isUsername, meetsPasswordRules } from "@/lib/utils/validation";

/**
 * Investor registration, in two steps:
 * 1. registerInvestor       → POST /auth/register (texts a 6-digit code)
 * 2. verifyRegistrationCode → POST /auth/otp/verify (activates the account and signs in)
 *    resendRegistrationCode → POST /auth/otp/resend
 *
 * The API identifies the pending registration by its mobile number, which is
 * kept in an HttpOnly cookie between the steps.
 */

const CODE_LENGTH = 6;

/** Timings from the API, in seconds, turned into the dates the verify page counts down to. */
const challengeTimes = object({
  otpExpiresInSec: withDefault(integer, 300),
  resendAfterSec: withDefault(integer, 60),
  devOtp: withDefault(nullable(string), null),
});

function toChallenge(masked: string, t: { otpExpiresInSec: number; resendAfterSec: number; devOtp: string | null }): PhoneChallenge {
  const now = Date.now();
  return {
    masked,
    codeLength: CODE_LENGTH,
    expiresAt: new Date(now + t.otpExpiresInSec * 1000).toISOString(),
    resendAvailableAt: new Date(now + t.resendAfterSec * 1000).toISOString(),
    devCode: t.devOtp,
  };
}

const registerResponse = map(
  object({
    publicId: string,
    mobile: withDefault(string, ""),
    otpExpiresInSec: withDefault(integer, 300),
    resendAfterSec: withDefault(integer, 60),
    devOtp: withDefault(nullable(string), null),
  }),
  (r): RegisterResponse => ({ publicId: r.publicId, phone: toChallenge(r.mobile, r) }),
);

const noPending: ApiError = { code: "registration_not_found", message: "This sign-up has expired. Start again from the registration form.", status: 404 };

/** The API's own wording for these is terse; these say what to do next. */
function friendlier(error: ApiError): ApiError {
  switch (error.code) {
    case "username_taken":
      return { ...error, message: "That username is taken. Try another one.", fields: { username: "That username is taken." } };
    case "mobile_taken":
      return { ...error, message: "That mobile number already has an account. Sign in instead.", fields: { mobile: "That mobile number already has an account." } };
    default:
      return error;
  }
}

/** Asked while the form is typed: POST /auth/availability. */
export async function checkInvestorAvailability(field: "username" | "mobile", value: string): Promise<ActionResult<Availability>> {
  const clean = field === "mobile" ? toMobileE164(value) : field === "username" && isUsername(value) ? value.trim().toLowerCase() : null;
  if (!clean) return { ok: false, error: invalid({}) };

  const res = checked(
    await universalApi({ endpoint: "/auth/availability", method: "POST", data: { [field]: clean } }),
    availability,
    "POST /auth/availability",
  );
  return res.ok ? { ok: true, data: res.data } : { ok: false, error: res.error };
}

export async function registerInvestor(input: RegisterInput): Promise<ActionResult<RegisterResponse>> {
  const mobile = toMobileE164(input?.mobile);
  const fields: Record<string, string> = {};
  if (!isUsername(input?.username)) fields.username = "Use 3 to 30 letters, numbers, dots or underscores.";
  if (!mobile) fields.mobile = "Enter a mobile number with its country code.";
  if (!meetsPasswordRules(input?.password)) fields.password = "Choose a password that meets all three rules.";
  else if (input.password !== input?.confirmPassword) fields.confirmPassword = "The two passwords don't match.";
  if (input?.acceptedRiskWarning !== true || input?.acceptedTerms !== true) fields.acceptedTerms = "Please confirm both statements to continue.";
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };

  const raw = await universalApi({
    endpoint: "/auth/register",
    method: "POST",
    data: {
      username: input.username.trim().toLowerCase(),
      password: input.password,
      confirmPassword: input.confirmPassword,
      mobile: mobile!,
      role: "USER",
    },
  });
  if (!raw.ok) return { ok: false, error: friendlier(raw.error) };
  const res = checked(raw, registerResponse, "POST /auth/register");
  if (!res.ok) return { ok: false, error: res.error };

  await savePendingMobile(mobile!);
  return { ok: true, data: res.data };
}

export async function verifyRegistrationCode(code: string): Promise<ActionResult<User>> {
  if (!isOtp(code, CODE_LENGTH)) return { ok: false, error: invalid({ code: "Enter the 6-digit code we texted you." }) };
  const mobile = await readPendingMobile();
  if (!mobile) return { ok: false, error: noPending };

  const res = checked(
    await universalApi({ endpoint: "/auth/otp/verify", method: "POST", data: { mobile, code } }),
    tokenResponse,
    "POST /auth/otp/verify",
  );
  if (!res.ok) return { ok: false, error: res.error };

  // A new account is signed in on this device until they sign out.
  await saveTokens(res.data.tokens, true);
  await clearPendingMobile();
  return { ok: true, data: res.data.user };
}

export async function resendRegistrationCode(maskedPhone: string): Promise<ActionResult<PhoneChallenge>> {
  const mobile = await readPendingMobile();
  if (!mobile) return { ok: false, error: noPending };

  const res = checked(
    await universalApi({ endpoint: "/auth/otp/resend", method: "POST", data: { mobile } }),
    challengeTimes,
    "POST /auth/otp/resend",
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, data: toChallenge(isFilled(maskedPhone) ? maskedPhone : "", res.data) };
}
