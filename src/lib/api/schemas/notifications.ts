import type { SignedInDevice, Statement, StatementDownload, TwoFactorState, LoginChallenge } from "@/types/account";
import type { Page } from "@/types/browse";
import type { AppNotification, NotificationLink, NotificationSettings, NotificationType } from "@/types/notifications";
import {
  array,
  boolean,
  either,
  formatFailure,
  isoDateTime,
  map,
  nullable,
  object,
  oneOf,
  string,
  withDefault,
  type DecodeFailure,
  type Decoder,
} from "@/lib/api/decode";

/**
 * Decoders for Step 7 (docs/backend-docs/08-notifications-account.md):
 * notifications, notification settings, statements, devices and two-step
 * sign-in. In lists, one broken item is dropped and logged; the rest still show.
 */

const dropped = (what: string) => (f: DecodeFailure) => console.error(`[api contract] dropped ${what}: ${formatFailure(f)}`);
const listOf = <T>(item: Decoder<T>, what: string) => array(item, { skipInvalid: true, onSkip: dropped(what) });

/** A bare list, or `{ data: [...] }`. */
const bareOrData = <T>(item: Decoder<T>, what: string): Decoder<T[]> =>
  either(
    listOf(item, what),
    map(object({ data: listOf(item, what) }), ({ data }) => data),
  );

const TYPES: NotificationType[] = [
  "kyc_approved",
  "kyc_rejected",
  "deposit_received",
  "payout",
  "renewed",
  "unlocked",
  "withdrawal_sent",
  "withdrawal_rejected",
  "closing_soon",
  "invested",
  "funding_closed",
  "product_live",
  "company_update",
  "new_device",
  "team_invite",
  "team_join_request",
  "team_request_approved",
  "team_request_rejected",
  "team_removed",
  "team_role_changed",
  "team_leader_changed",
  "team_closed",
  "other",
];

/** Ids and slugs go into page addresses: letters, numbers, `_`, `-` and `.`, up to 100. */
const SAFE_ID = /^[A-Za-z0-9_.-]{1,100}$/;

/**
 * Where a notification leads. A kind the app doesn't know, or a link whose id
 * isn't safe to put in an address, reads as "none": the notification still
 * shows, it just doesn't open anything.
 */
const link: Decoder<NotificationLink> = map(
  withDefault(object({ kind: withDefault(string, "none"), id: withDefault(nullable(string), null) }), { kind: "none", id: null }),
  ({ kind, id }): NotificationLink => {
    if (kind === "kyc" || kind === "security") return { kind };
    if ((kind === "product" || kind === "investment" || kind === "transaction" || kind === "team") && id !== null && SAFE_ID.test(id)) return { kind, id };
    return { kind: "none" };
  },
);

/** 51. One notification. An unknown type reads as "other"; title and createdAt are required. */
export const appNotification: Decoder<AppNotification> = object({
  id: string,
  type: withDefault(oneOf(TYPES, "other"), "other"),
  title: string,
  body: withDefault(string, ""),
  createdAt: isoDateTime,
  readAt: withDefault(nullable(isoDateTime), null),
  link,
});

/** 51. GET /notifications */
export const notificationPage: Decoder<Page<AppNotification>> = object({
  data: listOf(appNotification, "notification"),
  nextCursor: nullable(string),
});

/** 53. GET and PUT /me/notification-settings. A group left out reads as on, as the backend's default. */
export const notificationSettings: Decoder<NotificationSettings> = object({
  email: object({
    investments: withDefault(boolean, true),
    wallet: withDefault(boolean, true),
    watchlist: withDefault(boolean, true),
    companyUpdates: withDefault(boolean, true),
  }),
});

const statement: Decoder<Statement> = object({
  id: string,
  period: string,
  kind: oneOf(["monthly", "yearly"]),
  readyAt: isoDateTime,
});

/** 54. GET /statements */
export const statementList: Decoder<Statement[]> = bareOrData(statement, "statement");

/** 55. GET /statements/{id}/download. Only an https link is followed. */
export const statementDownload: Decoder<StatementDownload> = object({
  url: (input, path = "$") =>
    typeof input === "string" && /^https:\/\/[^\s]+$/.test(input)
      ? { ok: true, value: input }
      : { ok: false, path, expected: "https URL", received: typeof input === "string" ? "other URL" : typeof input },
  expiresAt: isoDateTime,
});

const device: Decoder<SignedInDevice> = object({
  id: string,
  name: withDefault(string, "Unknown device"),
  location: withDefault(nullable(string), null),
  lastActiveAt: isoDateTime,
  current: withDefault(boolean, false),
});

/** 56. GET /me/devices */
export const deviceList: Decoder<SignedInDevice[]> = bareOrData(device, "device");

/** 57. POST /me/2fa/confirm */
export const twoFactorState: Decoder<TwoFactorState> = object({ twoFactorEnabled: boolean });

/** 59. POST /auth/login when two-step sign-in is on: `{ "twoFactor": { challengeId, phoneHint } }`. */
export const loginChallenge: Decoder<LoginChallenge> = map(
  object({ twoFactor: object({ challengeId: string, phoneHint: withDefault(string, "your phone") }) }),
  ({ twoFactor }) => twoFactor,
);
