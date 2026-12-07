import {
  changeText,
  checkInvestAmount,
  draftKey,
  durationSpoken,
  durationText,
  firstPlan,
  investPath,
  isLockFor,
  isPlan,
  lockFor,
  maxInvestCents,
  parseDraft,
  shortfallCents,
} from "@/lib/invest/invest";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const limits = { minInvestmentCents: 5_000, maxInvestmentCents: 500_000, spaceLeftCents: 1_800_000 };

describe("plans and locks", () => {
  it("knows the plans and the locks each allows", () => {
    expect(isPlan("high_risk")).toBe(true);
    expect(isPlan("medium")).toBe(false);
    expect(isLockFor("high_risk", 1)).toBe(true);
    expect(isLockFor("high_risk", 7)).toBe(false);
    expect(isLockFor("low_risk", 7)).toBe(true);
    expect(isLockFor("low_risk", 15)).toBe(true);
    expect(isLockFor("low_risk", 1)).toBe(false);
    expect(isLockFor("low_risk", "15")).toBe(false);
  });

  it("sends 1 for High risk and the chosen lock for Low risk", () => {
    expect(lockFor("high_risk", 15)).toBe(1);
    expect(lockFor("low_risk", 15)).toBe(15);
  });

  it("starts on High risk when offered, else the only plan, else none", () => {
    expect(firstPlan(["low_risk", "high_risk"])).toBe("high_risk");
    expect(firstPlan(["low_risk"])).toBe("low_risk");
    expect(firstPlan([])).toBeNull();
  });

  it("builds the invest path", () => {
    expect(investPath("tea-co")).toBe("/app/products/tea-co/invest");
  });
});

describe("amounts", () => {
  it("caps the most at the space left", () => {
    expect(maxInvestCents(limits)).toBe(500_000);
    expect(maxInvestCents({ ...limits, spaceLeftCents: 12_000 })).toBe(12_000);
    expect(maxInvestCents({ ...limits, spaceLeftCents: -5 })).toBe(0);
  });

  it("says why an amount can't be invested", () => {
    expect(checkInvestAmount(null, limits, money)).toMatch(/enter an amount/i);
    expect(checkInvestAmount(4_999, limits, money)).toBe("The smallest investment is $50.00");
    expect(checkInvestAmount(500_001, limits, money)).toBe("The most you can invest in this product is $5000.00");
    expect(checkInvestAmount(12_001, { ...limits, spaceLeftCents: 12_000 }, money)).toBe("Only $120.00 of space is left");
    expect(checkInvestAmount(100_000, limits, money)).toBeNull();
  });

  it("works out how much more to deposit", () => {
    expect(shortfallCents(100_000, 65_000)).toBe(35_000);
    expect(shortfallCents(50_000, 65_000)).toBe(0);
    expect(shortfallCents(10_000, -200)).toBe(10_000);
  });

  it("signs the change from the amount put in", () => {
    expect(changeText(103_100, 100_000, money)).toBe("+$31.00");
    expect(changeText(98_500, 100_000, money)).toBe("−$15.00");
    expect(changeText(100_000, 100_000, money)).toBe("$0.00");
  });
});

describe("countdowns", () => {
  const s = 1000;
  const m = 60 * s;
  const h = 60 * m;

  it("shows days, hours, then seconds under an hour", () => {
    expect(durationText(3 * 24 * h + 6 * h + 5 * m)).toBe("3d 6h");
    expect(durationText(14 * h + 20 * m + 9 * s)).toBe("14h 20m");
    expect(durationText(12 * m + 5 * s)).toBe("12m 05s");
    expect(durationText(45 * s + 300)).toBe("45s");
    expect(durationText(-10)).toBe("0s");
  });

  it("speaks in whole minutes", () => {
    expect(durationSpoken(2 * 24 * h)).toBe("2 days");
    expect(durationSpoken(25 * h)).toBe("1 day 1 hour");
    expect(durationSpoken(25 * 24 * h + 3 * h)).toBe("25 days 3 hours");
    expect(durationSpoken(h)).toBe("1 hour");
    expect(durationSpoken(2 * h + m)).toBe("2 hours 1 minute");
    expect(durationSpoken(h + 30 * m)).toBe("1 hour 30 minutes");
    expect(durationSpoken(14 * m + 2 * s)).toBe("15 minutes");
    expect(durationSpoken(40 * s)).toBe("less than a minute");
    expect(durationSpoken(0)).toBe("less than a minute");
  });
});

describe("drafts", () => {
  it("keys the draft by product", () => {
    expect(draftKey("tea-co")).toBe("unisonex.invest.tea-co");
  });

  it("reads a good draft and drops anything else", () => {
    expect(parseDraft(JSON.stringify({ plan: "low_risk", lowRiskLock: 15, amountText: "1,000.50" }))).toEqual({
      plan: "low_risk",
      lowRiskLock: 15,
      amountText: "1,000.50",
    });
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft("{not json")).toBeNull();
    expect(parseDraft(JSON.stringify({ plan: "medium", lowRiskLock: 7, amountText: "1" }))).toBeNull();
    expect(parseDraft(JSON.stringify({ plan: "high_risk", lowRiskLock: 9, amountText: "1" }))).toBeNull();
    expect(parseDraft(JSON.stringify({ plan: "high_risk", lowRiskLock: 7, amountText: "<b>1</b>" }))).toBeNull();
    expect(parseDraft(JSON.stringify({ plan: "high_risk", lowRiskLock: 7 }))).toBeNull();
  });
});
