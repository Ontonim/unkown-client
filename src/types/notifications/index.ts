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
  /** A round: the investment went through. */
  | "invested"
  /** A round you invested in stopped taking money. */
  | "funding_closed"
  /** A "coming soon" product you asked to hear about is open. */
  | "product_live"
  | "company_update"
  | "new_device"
  /** Investor teams. */
  | "team_invite"
  | "team_join_request"
  | "team_request_approved"
  | "team_request_rejected"
  | "team_removed"
  | "team_role_changed"
  | "team_leader_changed"
  | "team_closed"
  /** A type this version of the app doesn't know yet: shown, and it opens its link if the link is known. */
  | "other";

/** Where tapping a notification goes (flow F11). `id` is a product or team slug, an investment id or a transaction id. */
export type NotificationLink =
  | { kind: "product"; id: string }
  | { kind: "investment"; id: string }
  | { kind: "transaction"; id: string }
  | { kind: "team"; id: string }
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
