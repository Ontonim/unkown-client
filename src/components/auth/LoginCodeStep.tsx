"use client";

import { SMS_CODE_LENGTH, useSmsCode } from "@/hooks/shared/useSmsCode";
import type { LoginChallenge } from "@/types/account";
import { FormError, Icon, SubmitButton } from "@/components/ui";
import { OtpInput } from "./OtpInput";

const ID = "login-code";

/**
 * The second step of a two-step sign-in (flow F12): the code sent by text
 * message. It signs in once all six digits are in, or when the button is pressed.
 */
export function LoginCodeStep({
  challenge,
  busy,
  error,
  onSubmit,
  onBack,
}: {
  challenge: LoginChallenge;
  busy: boolean;
  error: string | null;
  onSubmit: (code: string) => void;
  onBack: () => void;
}) {
  const { code, missing, change, submit } = useSmsCode(onSubmit, busy, error, ID, true);

  return (
    <div>
      <button type="button" onClick={onBack} className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-ink-500 hover:text-ink-900">
        <Icon name="arrowRight" className="size-4 rotate-180" />
        Back
      </button>
      <h1 className="display mt-4 text-4xl text-ink-900">Enter your code</h1>
      <p id={`${ID}-hint`} className="mt-3 text-[15px] leading-relaxed text-ink-500">
        Two-step sign-in is on. We sent a 6-digit code by text message to {challenge.phoneHint}.
      </p>

      <form onSubmit={submit} noValidate className="mt-8 space-y-5">
        {error && <FormError>{error}</FormError>}
        <OtpInput
          id={ID}
          label="Code from the text message"
          value={code}
          onChange={change}
          length={SMS_CODE_LENGTH}
          invalid={missing || Boolean(error)}
          disabled={busy}
          describedBy={missing ? `${ID}-error` : `${ID}-hint`}
        />
        {missing && (
          <p id={`${ID}-error`} className="text-[13px] font-medium text-danger-700">
            Enter all 6 digits of the code.
          </p>
        )}
        <div className="pt-2">
          <SubmitButton busy={busy} busyLabel="Checking…">
            Sign in
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
