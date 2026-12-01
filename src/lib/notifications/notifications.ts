import { IDENTITY_PATH } from "@/lib/kyc/steps";
import { investmentHref } from "@/lib/portfolio/portfolio";
import type { AppNotification, EmailGroup, NotificationType } from "@/types/notifications";

/**
 * Notification rules that don't need React: where each one leads (flow F11 in
 * docs/investor-app-plan.md) and how the list is grouped by day.
 */

export const SECURITY_PATH = "/app/account/security";
export const NOTIFICATIONS_PATH = "/app/notifications";

const enc = encodeURIComponent;

/**
 * The screen that explains a notification, never Home. Null when it has
 * nothing to open (the row then doesn't look tappable).
 */
export function notificationHref(n: Pick<AppNotification, "type" | "link">): string | null {
  const { link, type } = n;
  switch (link.kind) {
    case "product":
      return `/app/products/${enc(link.id)}${type === "company_update" ? "?tab=updates" : ""}`;
    case "investment":
      return investmentHref(link.id);
    case "transaction":
      return `/app/wallet/history/${enc(link.id)}`;
    case "kyc":
      return IDENTITY_PATH;
    case "security":
      return SECURITY_PATH;
    case "none":
      // Without a link, a few types still have an obvious place to go.
      if (type === "kyc_approved") return "/app/explore";
      if (type === "kyc_rejected") return IDENTITY_PATH;
      if (type === "deposit_received") return "/app/wallet";
      if (type === "new_device") return SECURITY_PATH;
      return null;
  }
}

/** The small icon beside each notification, so the type reads at a glance. */
export const notificationIcon: Record<NotificationType, "fingerprint" | "coins" | "chart" | "wallet" | "clock" | "building" | "shield" | "bell"> = {
  kyc_approved: "fingerprint",
  kyc_rejected: "fingerprint",
  deposit_received: "coins",
  payout: "chart",
  renewed: "chart",
  unlocked: "chart",
  withdrawal_sent: "wallet",
  withdrawal_rejected: "wallet",
  closing_soon: "clock",
  company_update: "building",
  new_device: "shield",
  other: "bell",
};

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** "Today", "Yesterday", or "28 Nov" (with the year when it isn't this year). */
export function dayLabel(iso: string, now: Date, locale = "en-GB"): string {
  const date = new Date(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (dayKey(date) === dayKey(now)) return "Today";
  if (dayKey(date) === dayKey(yesterday)) return "Yesterday";
  const sameYear = date.getFullYear() === now.getFullYear();
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) }).format(date);
}

/** Notifications grouped by day, newest day first, in the order the API sent them within a day. */
export function groupByDay<T extends Pick<AppNotification, "createdAt">>(items: T[], now: Date): Array<{ label: string; items: T[] }> {
  const groups: Array<{ label: string; items: T[] }> = [];
  for (const item of items) {
    const label = dayLabel(item.createdAt, now);
    const last = groups.at(-1);
    if (last && last.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

/** "3:17 pm": the time on each row; the day is in the group heading. */
export function timeOfDay(iso: string, locale = "en-GB"): string {
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", hour12: true })
    .format(new Date(iso))
    .replace(/\s?AM$/i, " am")
    .replace(/\s?PM$/i, " pm");
}

/** The email groups on the notification settings page, in order, with what each covers. */
export const EMAIL_GROUPS: Array<{ id: EmailGroup; label: string; explain: string }> = [
  { id: "investments", label: "Payouts, renewals and unlocks", explain: "When an investment pays out, renews or unlocks, with the profit or loss." },
  { id: "wallet", label: "Deposits and withdrawals", explain: "When money arrives in your wallet or is sent to your own wallet." },
  { id: "watchlist", label: "Products you watch", explain: "When a product on your watchlist is about to close." },
  { id: "companyUpdates", label: "Company updates", explain: "News from the companies whose products you've invested in." },
];
