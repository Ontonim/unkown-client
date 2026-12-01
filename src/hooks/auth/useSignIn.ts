"use client";

import { useCallback } from "react";
import { signIn as signInAction, verifyLoginCode } from "@/actions/auth/login";
import { useServerAction } from "@/hooks/shared/useServerAction";
import type { LoginChallenge } from "@/types/account";
import type { LoginInput, User } from "@/types/auth";
import type { ActionResult } from "@/types/shared";

/** Sign-in for /login: POST /auth/login. Too many attempts gets a "try again in N minutes" message. */
export function useSignIn() {
  const { run, pending } = useServerAction(signInAction);

  const signIn = useCallback(
    async (input: LoginInput): Promise<ActionResult<User | LoginChallenge>> => {
      const res = await run(input);
      if (res.ok || !["account_locked", "rate_limited"].includes(res.error.code) || !res.error.retryAfterSeconds) return res;

      const minutes = Math.ceil(res.error.retryAfterSeconds / 60);
      return { ok: false, error: { ...res.error, message: `Too many attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` } };
    },
    [run],
  );

  return { signIn, pending };
}

/** The second step of a two-step sign-in: POST /auth/login/2fa with the SMS code. */
export function useVerifyLoginCode() {
  const { run, pending } = useServerAction(verifyLoginCode);
  return { verify: run, pending };
}
