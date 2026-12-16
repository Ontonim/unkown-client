import {
  dayLabel,
  EMAIL_GROUPS,
  groupByDay,
  matchesNotificationFilter,
  NOTIFICATION_FILTERS,
  notificationHref,
  notificationIcon,
  timeOfDay,
  whenText,
} from "@/lib/notifications/notifications";
import type { NotificationType } from "@/types/notifications";

const at = (type: NotificationType, link: Parameters<typeof notificationHref>[0]["link"]) => ({ type, link });

describe("notificationHref (flow F11)", () => {
  it("opens the screen for each kind of link", () => {
    expect(notificationHref(at("closing_soon", { kind: "product", id: "tea-co" }))).toBe("/app/products/tea-co");
    expect(notificationHref(at("company_update", { kind: "product", id: "tea-co" }))).toBe("/app/products/tea-co?tab=updates");
    expect(notificationHref(at("payout", { kind: "investment", id: "inv_8f2c" }))).toBe("/app/portfolio/inv_8f2c");
    expect(notificationHref(at("withdrawal_sent", { kind: "transaction", id: "txn_1" }))).toBe("/app/wallet/history/txn_1");
    expect(notificationHref(at("kyc_rejected", { kind: "kyc" }))).toBe("/app/account/identity");
    expect(notificationHref(at("new_device", { kind: "security" }))).toBe("/app/account/security");
  });

  it("falls back to the obvious place for a few types without a link, and nothing for the rest", () => {
    expect(notificationHref(at("kyc_approved", { kind: "none" }))).toBe("/app/explore");
    expect(notificationHref(at("kyc_rejected", { kind: "none" }))).toBe("/app/account/identity");
    expect(notificationHref(at("deposit_received", { kind: "none" }))).toBe("/app/wallet");
    expect(notificationHref(at("new_device", { kind: "none" }))).toBe("/app/account/security");
    expect(notificationHref(at("other", { kind: "none" }))).toBeNull();
  });

  it("has an icon for every type", () => {
    expect(Object.keys(notificationIcon)).toHaveLength(23);
  });
});

describe("grouping by day", () => {
  const now = new Date(2026, 11, 1, 15, 0);

  it("names today, yesterday and earlier days", () => {
    expect(dayLabel(new Date(2026, 11, 1, 9, 0).toISOString(), now)).toBe("Today");
    expect(dayLabel(new Date(2026, 10, 30, 23, 0).toISOString(), now)).toBe("Yesterday");
    expect(dayLabel(new Date(2026, 10, 28, 9, 0).toISOString(), now)).toBe("28 Nov");
    expect(dayLabel(new Date(2025, 10, 28, 9, 0).toISOString(), now)).toBe("28 Nov 2025");
  });

  it("keeps the API's order within a day", () => {
    const items = [
      { id: "a", createdAt: new Date(2026, 11, 1, 14, 0).toISOString() },
      { id: "b", createdAt: new Date(2026, 11, 1, 8, 0).toISOString() },
      { id: "c", createdAt: new Date(2026, 10, 30, 8, 0).toISOString() },
    ];
    expect(groupByDay(items, now).map((g) => [g.label, g.items.map((i) => i.id)])).toEqual([
      ["Today", ["a", "b"]],
      ["Yesterday", ["c"]],
    ]);
  });

  it("shows the time in lower-case am and pm", () => {
    expect(timeOfDay(new Date(2026, 11, 1, 15, 17).toISOString())).toBe("3:17 pm");
  });

  it("lists the four email groups", () => {
    expect(EMAIL_GROUPS.map((g) => g.id)).toEqual(["investments", "wallet", "watchlist", "companyUpdates"]);
  });
});

describe("whenText (the bell's panel, which has no day headings)", () => {
  // 10:00 in Dhaka on 16 Dec 2026.
  const now = new Date("2026-12-16T04:00:00Z");
  it("says how long ago for the last hour", () => {
    expect(whenText("2026-12-16T03:59:40Z", now)).toBe("Just now");
    expect(whenText("2026-12-16T03:48:00Z", now)).toBe("12 min ago");
  });
  it("gives the time today, and the day as well before that", () => {
    expect(whenText("2026-12-16T01:15:00Z", now)).toBe("7:15 am");
    expect(whenText("2026-12-15T17:49:00Z", now)).toBe("Yesterday, 11:49 pm");
    expect(whenText("2026-12-10T05:00:00Z", now)).toBe("10 Dec");
  });
});

describe("notification filters", () => {
  it("puts money in and out, investments and the account under their own filter", () => {
    expect(matchesNotificationFilter({ type: "deposit_received" }, "money")).toBe(true);
    expect(matchesNotificationFilter({ type: "withdrawal_rejected" }, "money")).toBe(true);
    expect(matchesNotificationFilter({ type: "payout" }, "investments")).toBe(true);
    expect(matchesNotificationFilter({ type: "company_update" }, "investments")).toBe(true);
    expect(matchesNotificationFilter({ type: "new_device" }, "account")).toBe(true);
    expect(matchesNotificationFilter({ type: "team_invite" }, "account")).toBe(true);
    expect(matchesNotificationFilter({ type: "payout" }, "money")).toBe(false);
  });
  it("shows everything under All, and every type has a home", () => {
    expect(NOTIFICATION_FILTERS.map((f) => f.id)).toEqual(["all", "money", "investments", "account"]);
    for (const type of Object.keys(notificationIcon) as NotificationType[]) {
      expect(matchesNotificationFilter({ type }, "all")).toBe(true);
      expect(["money", "investments", "account"].some((f) => matchesNotificationFilter({ type }, f as "money"))).toBe(true);
    }
  });
});
