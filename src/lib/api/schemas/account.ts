import type { User } from "@/types/auth";
import type { UnreadCount } from "@/types/notifications";
import type { WalletSummary } from "@/types/wallet";
import {
  boolean,
  either,
  integer,
  isoDateTime,
  map,
  nullable,
  object,
  oneOf,
  string,
  withDefault,
  type Decoder,
} from "@/lib/api/decode";

/**
 * Decoders for the signed-in investor's own data: who they are, their tokens,
 * their wallet and their unread notifications. Each is typed against its type
 * in src/types, so the decoder and the type can't drift apart.
 *
 * Fields the app needs to work are required. Fields it only shows in passing
 * fall back to a safe default, so a backend that leaves one out doesn't take
 * the whole app down.
 */

/**
 * The API's user object (login, OTP verify, refresh and GET /me). An unknown
 * role or status reads as the most limited one, so nothing unlocks by mistake.
 */
export const userFields: Decoder<User> = map(
  object({
    id: string,
    publicId: withDefault(string, ""),
    username: string,
    mobile: withDefault(string, ""),
    role: oneOf(["USER", "COMPANY", "MODERATOR", "ADMIN"], "USER"),
    status: oneOf(["PENDING_OTP", "ACTIVE", "SUSPENDED"], "SUSPENDED"),
    createdAt: withDefault(string, ""),
    kycStatus: withDefault(oneOf(["not_started", "pending", "approved", "rejected"], "pending"), "not_started"),
    twoFactorEnabled: withDefault(boolean, false),
  }),
  (u): User => ({
    id: u.id,
    publicId: u.publicId,
    username: u.username,
    phone: u.mobile,
    role: u.role,
    status: u.status,
    kycStatus: u.kycStatus,
    twoFactorEnabled: u.twoFactorEnabled,
    createdAt: u.createdAt,
  }),
);

/** GET /me answers the user itself; `{ user }` is accepted too. */
export const meResponse: Decoder<User> = either(
  map(object({ user: userFields }), (body) => body.user),
  userFields,
);

export type TokenSet = { accessToken: string; refreshToken: string; expiresIn: number };

/** POST /auth/login, /auth/otp/verify and /auth/refresh: the tokens and the user. */
export const tokenResponse: Decoder<{ tokens: TokenSet; user: User }> = map(
  object({
    accessToken: string,
    refreshToken: string,
    // The spec says 900 (15 minutes); a missing value is treated the same.
    expiresIn: withDefault(integer, 900),
    user: userFields,
  }),
  ({ user, ...tokens }) => ({ tokens, user }),
);

/** GET /wallet/summary. Every amount is required: a wallet with a guessed balance is worse than an error. */
export const walletSummary: Decoder<WalletSummary> = object({
  currency: string,
  totalCents: integer,
  availableCents: integer,
  lockedLowRiskCents: integer,
  inHighRiskCents: integer,
  pendingCents: integer,
  unwithdrawnProfitCents: integer,
  nextUnlockAt: nullable(isoDateTime),
  nextPayoutAt: nullable(isoDateTime),
});

/** GET /notifications/unread-count */
export const unreadCount: Decoder<UnreadCount> = object({ count: integer });
