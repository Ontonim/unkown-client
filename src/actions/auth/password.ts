"use server";

import { universalApi } from "@/actions/universal-api";
import { invalid } from "@/lib/api/errors";
import type { ActionResult } from "@/types/shared";
import { isEmail, isFilled, isStrongPassword } from "@/lib/utils/validation";

/**
 * Password reset: API endpoints 7 and 8. The pages that call these are not
 * built yet ("Forgot password?" on /login still points to the FAQ).
 */

/** Always succeeds for a well-formed email, whether or not an account exists (no account probing). */
export async function requestPasswordReset(email: string): Promise<ActionResult<null>> {
  if (!isEmail(email)) return { ok: false, error: invalid({ email: "That email address doesn't look right." }) };

  const res = await universalApi<null>({
    endpoint: "/auth/password/forgot",
    method: "POST",
    data: { email: email.trim().toLowerCase() },
  });
  return res.ok ? { ok: true, data: null } : { ok: false, error: res.error };
}

export async function resetPassword(token: string, password: string): Promise<ActionResult<null>> {
  if (!isFilled(token)) return { ok: false, error: { code: "token_invalid", message: "This reset link isn't valid. Ask for a new one.", status: 400 } };
  if (!isStrongPassword(password)) return { ok: false, error: invalid({ password: "Choose a stronger password that meets all three rules." }) };

  const res = await universalApi<null>({
    endpoint: "/auth/password/reset",
    method: "POST",
    data: { token, password },
  });
  return res.ok ? { ok: true, data: null } : { ok: false, error: res.error };
}
