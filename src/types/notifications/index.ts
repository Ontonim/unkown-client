/** Notification shapes, as written in docs/backend-docs/02-app-shell.md and 08-notifications-account.md. */

/** GET /notifications/unread-count */
export type UnreadCount = { count: number };

export type NotificationType =
  | "kyc_approved"
  | "kyc_rejected"
  | "deposit_received"
  | "payout"
  | "renewed"
  | "unlocked"
  | "withdrawal_sent"
  | "withdrawal_rejected"
  | "closing_soon"
  | "company_update"
  | "new_device"
  /** A type this version of the app doesn't know yet: shown, and it opens its link if the link is known. */
  | "other";

/** Where tapping a notification goes (flow F11). `id` is a product slug, an investment id or a transaction id. */
export type NotificationLink =
  | { kind: "product"; id: string }
  | { kind: "investment"; id: string }
  | { kind: "transaction"; id: string }
  | { kind: "kyc" }
  | { kind: "security" }
  | { kind: "none" };

/** One notification (endpoint 51). */
export type AppNotification = {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  link: NotificationLink;
};

/** The email groups an investor can turn on or off (endpoint 53). Security emails always go out. */
export type EmailGroup = "investments" | "wallet" | "watchlist" | "companyUpdates";

export type NotificationSettings = { email: Record<EmailGroup, boolean> };
