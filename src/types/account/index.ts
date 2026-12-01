/** Account settings shapes, as written in docs/backend-docs/08-notifications-account.md. */

/** One statement (endpoint 54): a month or a year of investments, payouts and fees. */
export type Statement = {
  id: string;
  /** "2026-11" for a month, "2026" for a year. */
  period: string;
  kind: "monthly" | "yearly";
  readyAt: string;
};

/** A short-lived link to the statement's PDF (endpoint 55). */
export type StatementDownload = { url: string; expiresAt: string };

/** A device signed in to the account (endpoint 56). */
export type SignedInDevice = {
  id: string;
  /** "Chrome on Android", "Safari on iPhone". */
  name: string;
  /** "Dhaka, Bangladesh", or null when unknown. */
  location: string | null;
  lastActiveAt: string;
  /** The device making this request. It can't be removed here; Sign out does that. */
  current: boolean;
};

/** The answer to turning two-step sign-in on or off (endpoint 57, confirm). */
export type TwoFactorState = { twoFactorEnabled: boolean };

/** POST /auth/login when two-step sign-in is on (endpoint 59): a code is on its way. */
export type LoginChallenge = { challengeId: string; phoneHint: string };
