/**
 * Auth request and response shapes for the Unisonex API (its live reference is
 * GET /openapi.json on the API host). Dates are ISO 8601 strings in UTC.
 */

import type { KycStatus } from "@/types/kyc";

export type { KycStatus };

/** Who the account belongs to. This website is the investor app, for USER accounts. */
export type Role = "USER" | "COMPANY" | "MODERATOR" | "ADMIN";

/** PENDING_OTP until the phone code is confirmed; SUSPENDED accounts can't sign in. */
export type AccountStatus = "PENDING_OTP" | "ACTIVE" | "SUSPENDED";

export type User = {
  /** Internal UUID. */
  id: string;
  /** The 10-digit account number shown to the user. */
  publicId: string;
  username: string;
  /** E.164, e.g. "+8801712345678". */
  phone: string;
  role: Role;
  status: AccountStatus;
  /**
   * From the API's `kycStatus`. The live API doesn't send one yet, so it reads
   * as "not_started" until it does; an unknown value reads as "pending", so
   * nothing (deposits, questions) unlocks by mistake.
   */
  kycStatus: KycStatus;
  /** Two-step sign-in (endpoint 57): a code by SMS after the password. Off when the API doesn't say. */
  twoFactorEnabled: boolean;
  createdAt: string;
};

export type RegisterInput = {
  /** 3–30 characters: letters, numbers, "_" and ".". Saved in lower case. */
  username: string;
  /** A Bangladesh mobile number: 01712345678, 8801712345678 or +8801712345678. */
  mobile: string;
  password: string;
  confirmPassword: string;
  acceptedRiskWarning: boolean;
  acceptedTerms: boolean;
};

/** What the verify page needs after step 1 (or a resend). */
export type PhoneChallenge = {
  /** The masked number, e.g. "+880*******678". */
  masked: string;
  codeLength: number;
  expiresAt: string;
  resendAvailableAt: string;
  /**
   * The code itself. The API only sends it while it runs in development mode
   * (no SMS provider yet); production responses never include it.
   */
  devCode: string | null;
};

export type RegisterResponse = { publicId: string; phone: PhoneChallenge };

export type LoginInput = { username: string; password: string; remember: boolean };

/**
 * The registration waiting for its phone code. Kept in sessionStorage between
 * the form and the verify page, never in the URL. It holds no password and no
 * full number (the full number stays in an HttpOnly cookie).
 */
export type PendingRegistration = {
  publicId: string;
  maskedPhone: string;
  codeLength: number;
  resendAvailableAt: string;
  devCode: string | null;
};
