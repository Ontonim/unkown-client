"use client";

import Link from "next/link";
import { CODE_LIFETIME_MINUTES, clearPending } from "@/lib/auth/otp";
import type { PendingRegistration } from "@/types/auth";
import { Icon, ButtonLink, FormError, SubmitButton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { OtpInput } from "@/components/auth/OtpInput";
import { usePendingRegistration, usePhoneCode } from "@/hooks/auth/useVerifyPhoneForm";

/** Second step of investor registration: confirm the phone number with a one-time code. */
export function VerifyPhoneForm() {
  const { raw, pending, done, finish } = usePendingRegistration();

  if (done) return <AccountOpen />;
  if (raw === undefined) return <div className="h-96" aria-busy="true" />;

  if (!pending) {
    return (
      <div>
        <p className="label-mono text-ink-500">Confirm your phone</p>
        <h1 className="display mt-4 text-4xl text-ink-900 sm:text-5xl">Nothing to confirm yet</h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-500">
          Start by opening an investor account. We send the code once you submit your details.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/register" arrow>
            Open an investor account
          </ButtonLink>
        </div>
      </div>
    );
  }

  return <PhoneCode pending={pending} onDone={finish} />;
}

function AccountOpen() {
  return (
    <div role="status" className="animate-fade-in">
      <span className="flex size-12 items-center justify-center rounded-full bg-green-400 text-navy-950">
        <Icon name="check" className="size-6" strokeWidth={2.4} />
      </span>
      <h1 className="display mt-8 text-4xl text-ink-900 sm:text-5xl">Your account is open.</h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-500">
        Phone number confirmed and you&apos;re signed in. Next, complete a short identity check. It usually takes about
        ten minutes, and then you can invest.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <ButtonLink href="/app" arrow>
          Go to your account
        </ButtonLink>
      </div>
    </div>
  );
}

function PhoneCode({ pending, onDone }: { pending: PendingRegistration; onDone: () => void }) {
  const { length, code, codeStatus, message, error, restart, alreadyVerified, devCode, verified, wait, onCodeChange, resend, onSubmit } =
    usePhoneCode(pending, onDone);

  return (
    <div>
      <p className="label-mono text-ink-500">Step 2 of 2 · Confirm your phone</p>
      <h1 className="display mt-4 text-4xl text-ink-900 sm:text-5xl">Enter the code we texted you</h1>
      <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink-500">
        We sent a {length}-digit code to{" "}
        <span className="font-medium whitespace-nowrap text-ink-900 tabular">{pending.maskedPhone}</span>.{" "}
        <Link href="/register" className="font-medium whitespace-nowrap text-ink-900 underline underline-offset-4">
          Change number
        </Link>
      </p>

      {alreadyVerified && (
        <FormError>
          This number is already confirmed.{" "}
          <Link href="/login" onClick={() => clearPending()} className="font-medium underline underline-offset-4">
            Sign in
          </Link>
        </FormError>
      )}

      {restart && (
        <FormError>
          This sign-up has expired.{" "}
          <Link href="/register" onClick={() => clearPending()} className="font-medium underline underline-offset-4">
            Start again
          </Link>
        </FormError>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-10 space-y-6">
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="otp-phone" className="text-[13px] font-medium text-ink-900">
              Phone code
            </label>
            {verified && (
              <span className="label-mono flex items-center gap-1.5 text-navy-700">
                <Icon name="check" className="size-3.5" strokeWidth={2.6} />
                Confirmed
              </span>
            )}
          </div>
          <div className="mt-3">
            <OtpInput
              id="otp-phone"
              label="Phone code"
              value={code}
              onChange={onCodeChange}
              length={length}
              invalid={codeStatus === "error" && code.length === 0}
              disabled={verified || codeStatus === "checking"}
              describedBy="otp-phone-hint"
            />
          </div>
          <div
            id="otp-phone-hint"
            className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px]"
            aria-live="polite"
          >
            <span className={cn(codeStatus === "error" ? "text-danger-700" : "text-ink-500")}>
              {codeStatus === "checking"
                ? "Checking…"
                : verified
                  ? "Phone number confirmed."
                  : (message ?? `The code expires after ${CODE_LIFETIME_MINUTES} minutes.`)}
            </span>
            {!verified &&
              (wait > 0 ? (
                <span className="text-ink-500 tabular">
                  Resend in {Math.floor(wait / 60)}:{String(wait % 60).padStart(2, "0")}
                </span>
              ) : (
                <button type="button" onClick={() => void resend()} className="font-medium text-ink-900 underline underline-offset-4">
                  Resend code
                </button>
              ))}
          </div>
        </div>

        {error && <FormError>{error}</FormError>}

        <SubmitButton busy={false} busyLabel="">
          Open my account
          <Icon name="arrowRight" className="size-4 transition-transform group-hover:translate-x-0.5" />
        </SubmitButton>

        {devCode && !verified && (
          <p className="rounded-xl border border-dashed border-ink-900/25 px-4 py-3 text-[13px] text-ink-500">
            Test mode: the API is not sending text messages yet. Your code is{" "}
            <span className="font-medium text-ink-900 tabular">{devCode}</span>.
          </p>
        )}
      </form>
    </div>
  );
}
