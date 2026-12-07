/**
 * Browser-side helpers for the registration phone code.
 * Sending and checking codes happens in the server actions in
 * src/actions/auth/register.ts; this file only keeps the pending
 * registration between the form and the verify page.
 */

import type { PendingRegistration } from "@/types/auth";

export const OTP_LENGTH = 6;
export const RESEND_SECONDS = 60;
export const CODE_LIFETIME_MINUTES = 5;

/* --------------------------------------------------------------------------
 * The pending registration is kept in sessionStorage between the form and the
 * verify page, never in the URL. It holds no password and no full number.
 * ----------------------------------------------------------------------- */

const KEY = "unisonex:pending-registration";

export function savePending(p: PendingRegistration) {
  sessionStorage.setItem(KEY, JSON.stringify(p));
}

export function readPendingRaw(): string | null {
  return sessionStorage.getItem(KEY);
}

export function clearPending() {
  sessionStorage.removeItem(KEY);
}

export function parsePending(raw: string | null): PendingRegistration | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<PendingRegistration>;
    return p.publicId && p.maskedPhone
      ? {
          publicId: p.publicId,
          maskedPhone: p.maskedPhone,
          codeLength: p.codeLength ?? OTP_LENGTH,
          resendAvailableAt: p.resendAvailableAt ?? new Date().toISOString(),
          devCode: typeof p.devCode === "string" ? p.devCode : null,
        }
      : null;
  } catch {
    return null;
  }
}
