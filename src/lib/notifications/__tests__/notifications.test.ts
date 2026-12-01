import { dayLabel, EMAIL_GROUPS, groupByDay, notificationHref, notificationIcon, timeOfDay } from "@/lib/notifications/notifications";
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
    expect(Object.keys(notificationIcon)).toHaveLength(12);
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
