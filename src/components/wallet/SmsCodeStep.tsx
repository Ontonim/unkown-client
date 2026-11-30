"use client";

import { SMS_CODE_LENGTH, useSmsCode } from "@/hooks/wallet/useWalletScreens";
import { OtpInput } from "@/components/auth/OtpInput";
import { FormError, Icon, StickyActionBar, SubmitButton } from "@/components/ui";

/**
 * The fresh SMS code every money action asks for (flow F12): withdrawing,
 * and adding a withdrawal address. Sends the code once all six digits are in,
 * or when the button is pressed.
 */
export function SmsCodeStep({
  id,
  what,
  submitLabel,
  busy,
  error,
  onSubmit,
  onBack,
}: {
  id: string;
  /** "this withdrawal", "this address" */
  what: string;
  submitLabel: string;
  busy: boolean;
  error: string | null;
  onSubmit: (code: string) => void;
  onBack: () => void;
}) {
  const { code, missing, change, submit } = useSmsCode(onSubmit, busy, error, id);

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <button type="button" onClick={onBack} className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-ink-500 hover:text-ink-900">
        <Icon name="arrowRight" className="size-4 rotate-180" />
        Back
      </button>
      <div>
        <h2 className="text-xl font-semibold text-ink-900">Enter the code we sent you</h2>
        <p id={`${id}-hint`} className="mt-1.5 text-[15px] text-ink-500">
          We sent a 6-digit code by text message to the phone on your account. It confirms that {what} is really from you.
        </p>
      </div>

      {error && <FormError>{error}</FormError>}

      <OtpInput
        id={id}
        label="Code from the text message"
        value={code}
        onChange={change}
        length={SMS_CODE_LENGTH}
        invalid={missing || Boolean(error)}
        disabled={busy}
        describedBy={missing ? `${id}-error` : `${id}-hint`}
      />
      {missing && (
        <p id={`${id}-error`} className="text-[13px] font-medium text-danger-700">
          Enter all 6 digits of the code.
        </p>
      )}

      <StickyActionBar>
        <SubmitButton busy={busy} busyLabel="Checking…">
          {submitLabel}
        </SubmitButton>
      </StickyActionBar>
    </form>
  );
}
