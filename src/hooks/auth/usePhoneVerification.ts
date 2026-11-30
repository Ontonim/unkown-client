"use client";

import { useCallback } from "react";
import { resendRegistrationCode, verifyRegistrationCode } from "@/actions/auth/register";
import { useServerAction } from "@/hooks/shared/useServerAction";

/**
 * Step 2 of registration for /register/verify. The server keeps the pending
 * mobile number in a cookie, so neither call needs it from the browser.
 * verify → POST /auth/otp/verify (activates the account and signs in)
 * resend → POST /auth/otp/resend
 */
export function usePhoneVerification(maskedPhone: string) {
  const verifyAction = useServerAction(verifyRegistrationCode);
  const resendAction = useServerAction(resendRegistrationCode);
  const { run: runVerify } = verifyAction;
  const { run: runResend } = resendAction;

  const verify = useCallback((code: string) => runVerify(code), [runVerify]);
  const resend = useCallback(() => runResend(maskedPhone), [runResend, maskedPhone]);

  return { verify, resend, verifying: verifyAction.pending, resending: resendAction.pending };
}
