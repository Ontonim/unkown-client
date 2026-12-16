import {
  candleTime,
  unitValueSummary,
  isProductTab,
  productTabs,
  startTab,
  categoryLabel,
  closedReason,
  countriesText,
  estimateText,
  formatBytes,
  fundedPercent,
  initialsOf,
  isOpenToInvest,
  returnsIn,
  opensIn,
  timeLeft,
} from "@/lib/browse/format";
import { makeProductDetail } from "@/test/factories";

const now = Date.parse("2026-11-29T12:00:00Z");
const at = (ms: number) => new Date(now + ms).toISOString();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe("labels", () => {
  it.each([
    ["food_and_drink", "Food and drink"],
    ["energy", "Energy"],
    ["", "Other"],
  ])("names %p as %p", (id, label) => {
    expect(categoryLabel(id)).toBe(label);
  });

  it("lists countries, shortening a long list", () => {
    expect(countriesText(["BD", "GB"])).toBe("Bangladesh, United Kingdom");
    expect(countriesText(["BD", "GB", "AE"])).toBe("Bangladesh, United Kingdom and 1 more");
    expect(countriesText(["BD", "GB"], 1)).toBe("Bangladesh and 1 more");
  });

  it("makes initials", () => {
    expect(initialsOf("Dhaka Tea Co")).toBe("DT");
    expect(initialsOf("  ")).toBe("?");
  });

  it("formats file sizes", () => {
    expect([formatBytes(900), formatBytes(482_113), formatBytes(2_500_000)]).toEqual(["900 B", "471 KB", "2.4 MB"]);
  });
});

describe("estimateText", () => {
  it("shows a range, a single figure, or nothing", () => {
    expect(estimateText({ minPercent: 4.2, maxPercent: 7.5, basis: "history_90d" })).toBe("4.2% to 7.5%");
    expect(estimateText({ minPercent: 6, maxPercent: 6, basis: "company_forecast" })).toBe("About 6%");
    expect(estimateText({ minPercent: -0.5, maxPercent: 3.4, basis: "history_90d" })).toBe("−0.5% to 3.4%");
    expect(estimateText(null)).toBeNull();
  });
});

describe("fundedPercent", () => {
  const campaign = makeProductDetail().campaign;
  it("rounds down and stays within 0 to 100", () => {
    expect(fundedPercent(campaign)).toBe(64);
    expect(fundedPercent({ ...campaign, poolCents: 9_000_000 })).toBe(100);
    expect(fundedPercent({ ...campaign, targetCapCents: 0 })).toBe(0);
  });
});

describe("timeLeft", () => {
  it.each([
    [6 * DAY, "6 days left", false],
    [DAY + HOUR, "1 day left", false],
    [5 * HOUR + 12 * MIN, "5h 12m left", true],
    [30 * 1000, "1m left", true],
    [-1, "Closed", false],
  ])("%p ms reads %p", (ms, text, urgent) => {
    expect(timeLeft(at(ms), now)).toMatchObject({ text, urgent });
  });
});

describe("returnsIn", () => {
  it.each([
    [3 * DAY, "Returns in 3 days"],
    [DAY + 3 * HOUR + 27 * MIN, "Returns in 1d 3h"],
    [14 * HOUR + 20 * MIN, "Returns in 14h 20m"],
    [10 * MIN, "Returns in 10m"],
    [-5, "Returning now"],
  ])("%p ms reads %p", (ms, text) => {
    expect(returnsIn(at(ms), now)).toBe(text);
  });

  it("says Low risk money unlocks", () => {
    expect(returnsIn(at(15 * DAY), now, "low_risk")).toBe("Unlocks in 15 days");
    expect(returnsIn(at(10 * MIN), now, "low_risk")).toBe("Unlocks in 10m");
    expect(returnsIn(at(-5), now, "low_risk")).toBe("Unlocking now");
    expect(returnsIn(at(10 * MIN), now, "high_risk")).toBe("Returns in 10m");
  });
});

describe("can the investor put money in", () => {
  const open = makeProductDetail();
  const withStatus = (status: typeof open.campaign.status) => ({ ...open, campaign: { ...open.campaign, status } });

  it("is open while live with space left", () => {
    expect(isOpenToInvest(open)).toBe(true);
    expect(closedReason(open)).toBeNull();
  });

  it.each([
    ["scheduled", "Opens for investment soon."],
    ["fully_funded", "Fully funded. Space opens again when investments pay out."],
    ["closed", "Funding closed. The round is in progress."],
    ["completed", "Funding closed. The round is in progress."],
  ] as const)("explains a %s campaign", (status, reason) => {
    expect(isOpenToInvest(withStatus(status))).toBe(false);
    expect(closedReason(withStatus(status))).toBe(reason);
  });

  it("treats a live campaign with no space as full", () => {
    const full = { ...open, limits: { ...open.limits, spaceLeftCents: 0 } };
    expect(isOpenToInvest(full)).toBe(false);
    expect(closedReason(full)).toMatch(/Fully funded/);
  });
});

describe("isProductTab", () => {
  it("accepts only the product page's tabs", () => {
    expect(isProductTab("updates")).toBe(true);
    expect(isProductTab("admin")).toBe(false);
    expect(isProductTab(undefined)).toBe(false);
  });
});

describe("unitValueSummary", () => {
  const candle = (o: number, c: number) => ({ t: "2026-11-29T00:00:00Z", o, h: Math.max(o, c), l: Math.min(o, c), c });

  it("says the direction, the change and the range in words", () => {
    expect(unitValueSummary([candle(100, 101), candle(101, 102.1)], "7D")).toBe(
      "Unit value up 2.10% over the last 7 days, from 100.00 to 102.10.",
    );
    expect(unitValueSummary([candle(120, 117)], "ALL")).toBe("Unit value down 2.50% since it started, from 120.00 to 117.00.");
  });

  it("handles no change and no history", () => {
    expect(unitValueSummary([candle(100, 100)], "1D")).toBe("Unit value unchanged over the last day, from 100.00 to 100.00.");
    expect(unitValueSummary([candle(0, 5)], "1M")).toBe("Unit value unchanged over the last month, from 0.00 to 5.00.");
    expect(unitValueSummary([], "6M")).toBe("No unit value history yet.");
  });
});

describe("candleTime", () => {
  it("shows an hourly candle in Bangladesh time, and a daily one by its date", () => {
    expect(candleTime("2026-12-01T15:00:00Z", "1h", "en-GB")).toBe("1 Dec, 21");
    expect(candleTime("2026-12-01T00:00:00Z", "1d", "en-GB")).toBe("1 Dec 2026");
  });
});

describe("opensIn", () => {
  const at = Date.parse("2026-12-10T00:00:00Z");
  it("counts down to a coming soon product's opening", () => {
    expect(opensIn("2026-12-12T04:00:00Z", at)).toBe("Opens in 2d 4h");
    expect(opensIn("2026-12-10T03:07:12Z", at)).toBe("Opens in 3h 07m 12s");
    expect(opensIn("2026-12-10T00:05:09Z", at)).toBe("Opens in 05m 09s");
    expect(opensIn("2026-12-09T00:00:00Z", at)).toBe("Opening now");
  });
});

describe("productTabs", () => {
  it("gives a funding round no Sales or profit tab, and puts Risks inside About", () => {
    expect(productTabs({ funding: { plan: "low_risk" } }).map((t) => t.id)).toEqual(["overview", "documents", "updates", "questions"]);
    expect(productTabs({ funding: null }).map((t) => t.id)).toEqual(["overview", "sales", "profit", "documents", "updates", "questions"]);
  });

  it("opens About for a tab the product doesn't have", () => {
    const round = productTabs({ funding: { plan: "low_risk" } });
    expect(startTab(round, "updates")).toBe("updates");
    expect(startTab(round, "sales")).toBe("overview");
    expect(startTab(round, "risks")).toBe("overview");
  });
});
