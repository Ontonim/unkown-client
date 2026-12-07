"use client";

import { useTwoFactor } from "@/hooks/account/useAccountScreens";
import { SMS_CODE_LENGTH, useSmsCode } from "@/hooks/shared/useSmsCode";
import { OtpInput } from "@/components/auth/OtpInput";
import { FormError, SubmitButton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const CODE_ID = "two-factor-code";

function CodeForm({ busy, error, turningOn, onSubmit, onCancel }: { busy: boolean; error: string | null; turningOn: boolean; onSubmit: (code: string) => void; onCancel: () => void }) {
  const { code, missing, change, submit } = useSmsCode(onSubmit, busy, error, CODE_ID, true);
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p id={`${CODE_ID}-hint`} className="text-sm text-ink-700">
        We sent a 6-digit code by text message to the phone on your account. Enter it to {turningOn ? "turn two-step sign-in on" : "turn two-step sign-in off"}.
      </p>
      {error && <FormError>{error}</FormError>}
      <OtpInput
        id={CODE_ID}
        label="Code from the text message"
        value={code}
        onChange={change}
        length={SMS_CODE_LENGTH}
        invalid={missing || Boolean(error)}
        disabled={busy}
        describedBy={missing ? `${CODE_ID}-error` : `${CODE_ID}-hint`}
      />
      {missing && (
        <p id={`${CODE_ID}-error`} className="text-[13px] font-medium text-danger-700">
          Enter all 6 digits of the code.
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <SubmitButton busy={busy} busyLabel="Checking…">
          {turningOn ? "Turn on" : "Turn off"}
        </SubmitButton>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-12 w-full items-center justify-center rounded-full border border-ink-900/15 px-6 text-[15px] font-semibold text-ink-900 hover:border-ink-900/40"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

/**
 * Two-step sign-in (endpoint 57): a code by text message after the password.
 * Turning it on or off asks for a fresh code (flow F12).
 */
export function TwoFactorSection({ enabled: initialEnabled }: { enabled: boolean }) {
  const t = useTwoFactor(initialEnabled);
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <p className="text-sm text-ink-700">
          {t.enabled
            ? "On. After your password, we text a code to your phone."
            : "Off. Turn it on so a stolen password alone can't open your account."}
        </p>
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold", t.enabled ? "bg-success-50 text-success-700" : "bg-sand-100 text-ink-700")}>
          {t.enabled ? "On" : "Off"}
        </span>
      </div>
      {t.done && (
        <p role="status" className="rounded-xl bg-success-50 px-4 py-3 text-sm text-success-700">
          {t.done}
        </p>
      )}
      {t.error && <FormError>{t.error}</FormError>}
      {t.askingCode ? (
        <CodeForm key={t.pendingId} busy={t.busy} error={t.codeError} turningOn={!t.enabled} onSubmit={(code) => void t.submitCode(code)} onCancel={t.cancel} />
      ) : (
        <button
          type="button"
          onClick={() => void t.begin()}
          disabled={t.busy}
          className={cn(
            "inline-flex h-11 w-full items-center justify-center rounded-full px-5 text-sm font-semibold disabled:cursor-wait disabled:opacity-70 sm:w-auto",
            t.enabled ? "border border-ink-900/15 text-ink-900 hover:border-ink-900/40" : "bg-navy-900 text-white hover:bg-navy-700",
          )}
        >
          {t.busy ? "Sending a code…" : t.enabled ? "Turn off two-step sign-in" : "Turn on two-step sign-in"}
        </button>
      )}
    </div>
  );
}
