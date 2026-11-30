"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { usePhoneVerification } from "@/hooks/auth/usePhoneVerification";
import { OTP_LENGTH, RESEND_SECONDS, clearPending, parsePending, readPendingRaw } from "@/lib/auth/otp";
import type { PendingRegistration } from "@/types/auth";

/** Phone verification, the second step of investor registration (/register/verify). */

// sessionStorage never changes while this page is open, so there is nothing to subscribe to.
const noSubscribe = () => () => {};

/**
 * The registration waiting for its code, read from sessionStorage (undefined
 * on the server), and whether the account is now open. `done` lives here, not
 * in the code step: finishing clears sessionStorage, which would otherwise
 * unmount the success screen.
 */
export function usePendingRegistration() {
  const raw = useSyncExternalStore(noSubscribe, readPendingRaw, () => undefined);
  // Held here, not in the code step: finishing clears sessionStorage, which would otherwise unmount the success screen.
  const [done, setDone] = useState(false);
  const pending = parsePending(raw ?? null);

  return { raw, pending, done, finish: () => setDone(true) };
}

export type CodeStatus = "idle" | "checking" | "verified" | "error";

/**
 * The code boxes: checking a full code as soon as it is typed, the messages
 * for wrong, expired and used-up codes, the resend countdown, and finishing.
 */
export function usePhoneCode(pending: PendingRegistration, onDone: () => void) {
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

  return { length, code, codeStatus, message, error, restart, alreadyVerified, devCode, verified, wait, onCodeChange, resend, onSubmit };
}
