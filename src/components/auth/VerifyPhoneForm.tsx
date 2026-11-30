"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { CODE_LIFETIME_MINUTES, OTP_LENGTH, RESEND_SECONDS, clearPending, parsePending, readPendingRaw } from "@/lib/auth/otp";
import type { PendingRegistration } from "@/types/auth";
import { Icon, ButtonLink, FormError, SubmitButton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { OtpInput } from "@/components/auth/OtpInput";
import { usePhoneVerification } from "@/hooks/auth/usePhoneVerification";

// sessionStorage never changes while this page is open, so there is nothing to subscribe to.
const noSubscribe = () => () => {};

/** Second step of investor registration: confirm the phone number with a one-time code. */
export function VerifyPhoneForm() {
  const raw = useSyncExternalStore(noSubscribe, readPendingRaw, () => undefined);
  // Held here, not in the code step: finishing clears sessionStorage, which would otherwise unmount the success screen.
  const [done, setDone] = useState(false);
  const pending = parsePending(raw ?? null);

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

  return <PhoneCode pending={pending} onDone={() => setDone(true)} />;
}

function AccountOpen() {
  return (
    <div role="status" className="animate-fade-in">
      <span className="flex size-12 items-center justify-center rounded-full bg-lime-400 text-pine-950">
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

type CodeStatus = "idle" | "checking" | "verified" | "error";

function PhoneCode({ pending, onDone }: { pending: PendingRegistration; onDone: () => void }) {
  const router = useRouter();
  const { verify, resend: resendCode } = usePhoneVerification(pending.maskedPhone);
  const length = pending.codeLength || OTP_LENGTH;
  const [code, setCode] = useState("");
  const [codeStatus, setCodeStatus] = useState<CodeStatus>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(() => Date.parse(pending.resendAvailableAt) || Date.now() + RESEND_SECONDS * 1000);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const [restart, setRestart] = useState(false);
  const [alreadyVerified, setAlreadyVerified] = useState(false);
  const [devCode, setDevCode] = useState(pending.devCode);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  async function check(value: string) {
    setCodeStatus("checking");
    setMessage(null);
    // Success activates the account and signs in.
    const res = await verify(value);
    if (res.ok) {
      setCodeStatus("verified");
      return;
    }

    const e = res.error;
    if (e.code === "registration_not_found") setRestart(true);
    if (e.code === "already_verified") setAlreadyVerified(true);
    // The API ends a code after 5 wrong tries ("otp_attempts"); a new one can be sent straight away.
    if (e.code === "otp_attempts" || e.code === "otp_expired") setResendAt(Date.now());
    const text =
      e.code === "otp_expired"
        ? "That code has expired. Ask for a new one."
        : e.code === "otp_attempts"
          ? "Too many wrong codes. Ask for a new one."
          : e.code === "already_verified"
            ? "This number is already confirmed. Sign in instead."
            : e.message;

    // Clear the boxes and put the cursor back in the first one, ready for a fresh attempt.
    setCode("");
    setCodeStatus("error");
    setMessage(text);
    requestAnimationFrame(() => document.getElementById("otp-phone")?.focus());
  }

  function onCodeChange(value: string) {
    setError(null);
    setCode(value);
    // Keep the "wrong code" message visible until the new attempt is complete.
    if (codeStatus !== "error" || value.length === length) {
      setCodeStatus("idle");
      setMessage(null);
    }
    if (value.length === length) void check(value);
  }

  async function resend() {
    setCode("");
    setCodeStatus("idle");
    setResendAt(Date.now() + RESEND_SECONDS * 1000);
    setMessage("Sending a new code…");
    const res = await resendCode();
    if (res.ok) {
      setResendAt(Date.parse(res.data.resendAvailableAt) || Date.now() + RESEND_SECONDS * 1000);
      setDevCode(res.data.devCode);
      setMessage("New code sent. Earlier codes no longer work.");
    } else {
      if (res.error.retryAfterSeconds) setResendAt(Date.now() + res.error.retryAfterSeconds * 1000);
      if (res.error.code === "registration_not_found") setRestart(true);
      setMessage(res.error.message);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (codeStatus !== "verified") {
      setError(`Enter the ${length}-digit code we sent to your phone.`);
      return;
    }
    // The account is already active and signed in: the verify call did both.
    onDone();
    clearPending();
    router.refresh();
  }

  const verified = codeStatus === "verified";
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));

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
              <span className="label-mono flex items-center gap-1.5 text-pine-700">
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
