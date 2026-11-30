"use client";

import { useCallback } from "react";
import { registerInvestor } from "@/actions/auth/register";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { savePending } from "@/lib/auth/otp";
import type { RegisterInput, RegisterResponse } from "@/types/auth";
import type { ActionResult } from "@/types/shared";

/**
 * Step 1 of registration for /register: POST /auth/register. On success the
 * pending registration is kept for /register/verify, which reads it back.
 */
export function useRegisterInvestor() {
  const { run, pending } = useServerAction(registerInvestor);

  const register = useCallback(
    async (input: RegisterInput): Promise<ActionResult<RegisterResponse>> => {
      const res = await run(input);
      if (res.ok) {
        savePending({
          publicId: res.data.publicId,
          maskedPhone: res.data.phone.masked,
          codeLength: res.data.phone.codeLength,
          resendAvailableAt: res.data.phone.resendAvailableAt,
          devCode: res.data.phone.devCode,
        });
      }
      return res;
    },
    [run],
  );

  return { register, pending };
}
