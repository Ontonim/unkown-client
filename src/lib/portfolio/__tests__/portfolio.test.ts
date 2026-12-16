import {
  calculatingText,
  countdownLabel,
  feeText,
  formatUnitValue,
  investmentHref,
  investmentPhase,
  isInvestmentFilter,
  isInvestmentId,
  portfolioPath,
  profitText,
  RECHECK_EVERY_MS,
  recheckPlan,
  serverPhase,
  STILL_CALCULATING_AFTER_MS,
  termText,
  timelineSteps,
  unitChangeText,
} from "@/lib/portfolio/portfolio";
import { makeInvestment } from "@/test/factories";

const money = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const ENDS = Date.parse("2026-11-30T15:17:00.000Z");
const result = { payoutCents: 101_990, profitCents: 2_000, transactionFeeCents: 10, endUnitValue: 122.4, paidOutAt: "2026-11-30T15:17:04.000Z" };

describe("tabs and addresses", () => {
  it("knows the three tabs and keeps Active out of the URL", () => {
    expect(["active", "completed", "cancelled"].every(isInvestmentFilter)).toBe(true);
    expect(isInvestmentFilter("paid_out")).toBe(false);
    expect(portfolioPath("active")).toBe("/app/portfolio");
    expect(portfolioPath("completed")).toBe("/app/portfolio?status=completed");
  });

  it("only takes safe ids into addresses", () => {
    expect(investmentHref("inv_8f2c")).toBe("/app/portfolio/inv_8f2c");
    expect(isInvestmentId("inv_8f2c-1")).toBe(true);
    expect(isInvestmentId("../x")).toBe(false);
    expect(isInvestmentId("a".repeat(65))).toBe(false);
    expect(isInvestmentId(7)).toBe(false);
  });
});

describe("investmentPhase", () => {
  it("counts down, then calculates, then says it is still calculating after 2 hours", () => {
    const inv = makeInvestment();
    expect(investmentPhase(inv, ENDS - 1)).toBe("counting");
    expect(investmentPhase(inv, ENDS)).toBe("calculating");
    expect(investmentPhase(inv, ENDS + STILL_CALCULATING_AFTER_MS)).toBe("still_calculating");
    expect(investmentPhase(makeInvestment({ status: "calculating" }), ENDS - 60_000)).toBe("calculating");
  });

  it("is paid out only with the figures, and cancelled whatever the clock", () => {
    expect(investmentPhase(makeInvestment({ status: "paid_out", result }), ENDS)).toBe("paid_out");
    expect(investmentPhase(makeInvestment({ status: "paid_out", result: null }), ENDS)).toBe("calculating");
    expect(investmentPhase(makeInvestment({ status: "cancelled" }), ENDS - 1)).toBe("cancelled");
  });

  it("follows the server's status before the clock is known", () => {
    expect(serverPhase(makeInvestment())).toBe("counting");
    expect(serverPhase(makeInvestment({ status: "calculating" }))).toBe("calculating");
    expect(serverPhase(makeInvestment({ status: "paid_out", result }))).toBe("paid_out");
  });
});

describe("words", () => {
  it("says profit, loss and fees in words", () => {
    expect(profitText(2_000, money)).toBe("Profit $20.00");
    expect(profitText(-1_500, money)).toBe("Loss $15.00");
    expect(profitText(0, money)).toBe("No profit or loss");
    expect(feeText(10, money)).toBe("Fee $0.10");
    expect(feeText(0, money)).toBe("No fee");
  });

  it("gives both calculating messages", () => {
    expect(calculatingText("calculating")).toMatch(/usually takes a few minutes/);
    expect(calculatingText("still_calculating")).toMatch(/Your money is safe/);
  });

  it("names the term and formats unit values", () => {
    expect(termText({ plan: "high_risk", lockDays: 1 })).toBe("24 hours");
    expect(termText({ plan: "low_risk", lockDays: 15 })).toBe("15 days");
    expect(termText({ plan: "low_risk", lockDays: 1 })).toBe("1 day");
    const slot = { slotHours: 8, returnPercent: null, resultAt: "2026-12-09T23:00:00.000Z", reason: null };
    expect(termText({ plan: "high_risk", lockDays: 0, round: slot })).toBe("8 hours");
    expect(termText({ plan: "high_risk", lockDays: 0, round: { ...slot, slotHours: 1 } })).toBe("1 hour");
    expect(termText({ plan: "low_risk", lockDays: 25, round: { ...slot, slotHours: null } })).toBe("Funding round");
    expect(countdownLabel({ plan: "low_risk", round: null })).toBe("Unlocks in");
    expect(countdownLabel({ plan: "high_risk", round: null })).toBe("Returns in");
    expect(countdownLabel({ plan: "low_risk", round: slot })).toBe("Paid out in");
    expect(countdownLabel({ plan: "high_risk", round: slot })).toBe("Result in");
    expect(formatUnitValue(120)).toBe("120.00");
    expect(formatUnitValue(0.04123)).toBe("0.0412");
  });

  it("shows the change in unit value with a sign", () => {
    expect(unitChangeText(120, 121.38)).toBe("+1.15%");
    expect(unitChangeText(120, 119.52)).toBe("−0.40%");
    expect(unitChangeText(120, 120.0001)).toBe("0.00%");
    expect(unitChangeText(0, 5)).toBe("");
  });
});

describe("timelineSteps", () => {
  const events = [
    { type: "started" as const, at: "2026-11-29T15:17:01.000Z" },
    { type: "invested" as const, at: "2026-11-29T15:17:00.000Z" },
  ];

  it("puts events in order and adds the return still to come", () => {
    const steps = timelineSteps(events, makeInvestment(), "counting");
    expect(steps.map((s) => [s.label, s.upcoming])).toEqual([
      ["Invested", false],
      ["Started", false],
      ["Returns", true],
    ]);
    expect(timelineSteps([], makeInvestment({ plan: "low_risk", lockDays: 7 }), "counting")[0].label).toBe("Unlocks");
  });

  it("names every event, Low risk payouts as unlocked", () => {
    const all = (["calculating", "paid_out", "renewed", "cancelled"] as const).map((type, i) => ({ type, at: `2026-11-30T15:1${i}:00.000Z` }));
    expect(timelineSteps(all, makeInvestment(), "paid_out").map((s) => s.label)).toEqual([
      "Calculating the return",
      "Paid out",
      "Renewed",
      "Cancelled, money back in your wallet",
    ]);
    expect(timelineSteps(all.slice(1, 2), makeInvestment({ plan: "low_risk" }), "paid_out")[0].label).toBe("Unlocked and paid out");
  });
});

describe("recheckPlan", () => {
  it("asks just after the end, then every 30 seconds", () => {
    expect(recheckPlan(makeInvestment(), ENDS - 60_000)).toEqual({ firstMs: 62_000, everyMs: RECHECK_EVERY_MS });
    expect(recheckPlan(makeInvestment(), ENDS + 5_000)).toEqual({ firstMs: RECHECK_EVERY_MS, everyMs: RECHECK_EVERY_MS });
    expect(recheckPlan(makeInvestment({ status: "calculating" }), ENDS - 60_000)).toEqual({ firstMs: RECHECK_EVERY_MS, everyMs: RECHECK_EVERY_MS });
  });

  it("doesn't ask when nothing will change, or the end is too far off for a timer", () => {
    expect(recheckPlan(makeInvestment({ status: "paid_out" }), ENDS)).toBeNull();
    expect(recheckPlan(makeInvestment({ status: "cancelled" }), ENDS)).toBeNull();
    expect(recheckPlan(makeInvestment({ maturesAt: "2027-06-01T00:00:00.000Z" }), ENDS)).toBeNull();
  });
});
