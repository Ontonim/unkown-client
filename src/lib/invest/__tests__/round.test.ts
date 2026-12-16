import {
  isRound,
  isRoundSlot,
  percentText,
  roundCardText,
  roundShortText,
  roundDate,
  roundExample,
  roundPayoutCents,
  roundPhases,
  roundProfitCents,
  roundResult,
  roundTotals,
  slotText,
  rangeText,
  xText,
  slotRangeText,
  rangePayout,
  slotPayout,
  payoutRangeText,
  slotRange,
} from "@/lib/invest/round";
import { formatCents } from "@/lib/utils/format";
import { makeInvestment, makeProductSummary, makeRoundInfo, makeRoundProduct, makeSlotRound } from "@/test/factories";

const money = (c: number) => formatCents(c, "USD");
const at = (iso: string) => new Date(iso).getTime();

describe("round money", () => {
  it("pays 6.5% on $1,000 and on the full $30,000", () => {
    expect(roundPayoutCents(100_000, 6.5)).toBe(106_500);
    expect(roundPayoutCents(3_000_000, 6.5)).toBe(3_195_000);
    expect(roundPayoutCents(1_200_000, 6.5)).toBe(1_278_000);
  });

  it("takes losses, everything at −100%, and cuts fractions toward zero like the API", () => {
    expect(roundProfitCents(100_000, -20)).toBe(-20_000);
    expect(roundPayoutCents(100_000, -100)).toBe(0);
    expect(roundPayoutCents(100_000, -150)).toBe(0);
    expect(roundProfitCents(333, 6.5)).toBe(21);
    expect(roundProfitCents(333, -6.5)).toBe(-21);
  });

  it("adds the company's own money to the target", () => {
    expect(roundTotals(makeRoundInfo(), 3_000_000)).toEqual({ ownCents: 2_000_000, raisingCents: 3_000_000, totalCents: 5_000_000 });
    expect(roundTotals(makeSlotRound(), 100)).toEqual({ ownCents: 0, raisingCents: 100, totalCents: 100 });
  });
});

describe("round text", () => {
  it("writes percents, slots, dates and the example", () => {
    expect(percentText(6.5)).toBe("6.5%");
    expect(percentText(5, true)).toBe("+5%");
    expect(percentText(-20, true)).toBe("−20%");
    expect(percentText(-20)).toBe("−20%");
    expect(percentText(0, true)).toBe("0%");
    expect(slotText(1)).toBe("1 hour");
    expect(slotText(8)).toBe("8 hours");
    expect(roundDate("2026-12-31T12:00:00.000Z")).toBe("Dec 31, 2026");
    expect(roundExample({ minPercent: 7, maxPercent: 10 }, money)).toBe("$1,000.00 → $1,070.00–$1,100.00");
    expect(roundExample({ minPercent: 8, maxPercent: 8 }, money)).toBe("$1,000.00 → $1,080.00");
  });

  it("says a card's return: the range or the slots with their estimates", () => {
    expect(roundCardText(makeRoundInfo())).toBe("7%–10% return");
    expect(roundCardText(makeRoundInfo({ returnRange: null }))).toBe("Return range");
    expect(roundCardText(makeSlotRound())).toBe("Slots: 4h, 8h, 24h · 0x–4x");
    expect(roundCardText(makeSlotRound({ slots: [] }))).toBe("Slots: 4h, 8h, 24h");
    expect(roundCardText(makeSlotRound({ slotHours: [] }))).toBe("Slots");
  });

  it("says a compact card's return in plain words: the range, or the hours for High risk", () => {
    expect(roundShortText(makeRoundInfo())).toBe("7%–10% return");
    expect(roundShortText(makeSlotRound())).toBe("4 to 24 hours");
    expect(roundShortText(makeSlotRound({ slotHours: [24] }))).toBe("24 hours");
    expect(roundShortText(makeSlotRound({ slotHours: [] }))).toBe("Hours");
  });

  it("writes ranges in percent and in x, and what could come back", () => {
    expect(rangeText({ minPercent: 7, maxPercent: 10 })).toBe("7%–10%");
    expect(rangeText({ minPercent: 8, maxPercent: 8 })).toBe("8%");
    expect(xText(1.5)).toBe("1.5x");
    expect(slotRangeText({ minX: 0.5, maxX: 1.5 })).toBe("0.5x–1.5x");
    expect(slotRangeText({ minX: 2, maxX: 2 })).toBe("2x");
    expect(rangePayout(100_000, { minPercent: 7, maxPercent: 10 })).toEqual({ minCents: 107_000, maxCents: 110_000 });
    expect(slotPayout(10_000, { minX: 0, maxX: 4 })).toEqual({ minCents: 0, maxCents: 40_000 });
    expect(payoutRangeText({ minCents: 100, maxCents: 100 }, money)).toBe("$1.00");
    expect(slotRange(makeSlotRound(), 8)).toEqual({ slotHours: 8, minX: 0, maxX: 2 });
    expect(slotRange(makeSlotRound(), null)).toBeUndefined();
  });

  it("knows the slots and which products are rounds", () => {
    expect(isRoundSlot(8)).toBe(true);
    expect(isRoundSlot(6)).toBe(false);
    expect(isRound(makeRoundProduct())).toBe(true);
    expect(isRound(makeProductSummary())).toBe(false);
  });
});

describe("roundPhases", () => {
  const campaign = makeRoundProduct().campaign;
  const states = (round = makeRoundInfo(), now: string, c = campaign) => roundPhases(round, c, at(now)).map((p) => `${p.key}:${p.state}`);

  it("walks a Low risk round from raising to paid out", () => {
    expect(states(makeRoundInfo(), "2026-12-10T00:00:00Z")).toEqual(["raise:now", "send:next", "work:next", "payout:next"]);
    expect(states(makeRoundInfo(), "2026-12-16T00:00:00Z")).toEqual(["raise:done", "send:now", "work:next", "payout:next"]);
    const sent = makeRoundInfo({ releasedAt: "2026-12-16T09:00:00.000Z" });
    expect(states(sent, "2026-12-20T00:00:00Z")).toEqual(["raise:done", "send:done", "work:now", "payout:next"]);
    expect(states(sent, "2026-12-30T12:00:00Z")).toEqual(["raise:done", "send:done", "work:done", "payout:now"]);
    expect(states(sent, "2027-01-01T00:00:00Z")).toEqual(["raise:done", "send:done", "work:done", "payout:done"]);
  });

  it("keeps working while there is no end date, and treats a closed campaign as done raising", () => {
    const open = makeRoundInfo({ releasedAt: "2026-12-16T09:00:00.000Z", workEndsAt: null, payoutAt: null });
    expect(states(open, "2027-03-01T00:00:00Z")).toEqual(["raise:done", "send:done", "work:now", "payout:next"]);
    expect(states(makeRoundInfo(), "2026-12-10T00:00:00Z", { ...campaign, status: "closed" })[0]).toBe("raise:done");
  });

  it("has only the raising step for High risk", () => {
    expect(states(makeSlotRound(), "2026-12-10T00:00:00Z")).toEqual(["raise:now"]);
    expect(states(makeSlotRound(), "2026-12-20T00:00:00Z")).toEqual(["raise:done"]);
  });
});

describe("roundResult", () => {
  it("is null for a classic investment", () => {
    expect(roundResult(makeInvestment())).toBeNull();
  });

  it("shows a known percent with what comes back, and a hidden one with when it shows", () => {
    expect(roundResult(makeInvestment({ round: { slotHours: null, returnPercent: 6.5, resultAt: "2026-12-31T00:00:00.000Z", reason: null } }))).toEqual({
      known: true,
      percent: 6.5,
      payoutCents: 106_500,
    });
    expect(roundResult(makeInvestment({ round: { slotHours: 8, returnPercent: null, resultAt: "2026-12-09T23:00:00.000Z", reason: null } }))).toEqual({
      known: false,
      at: "2026-12-09T23:00:00.000Z",
    });
  });
});
