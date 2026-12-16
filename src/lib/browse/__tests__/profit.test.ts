import { EXAMPLE_CENTS, profitExample, profitRangeText, signedMoney, totalBack } from "@/lib/browse/profit";
import { makeRoundInfo, makeSlotRound } from "@/test/factories";

const dollars = (cents: number) => `$${(cents / 100).toLocaleString("en-US")}`;

describe("profitExample", () => {
  it("works a Low risk round's range into profit on $1,000", () => {
    expect(profitExample({ funding: makeRoundInfo(), estimate: null })).toEqual({
      kind: "profit",
      amountCents: EXAMPLE_CENTS,
      minCents: 7_000,
      maxCents: 10_000,
    });
  });

  it("says what could come back for High risk, from the widest slot range", () => {
    expect(profitExample({ funding: makeSlotRound(), estimate: null })).toEqual({
      kind: "back",
      amountCents: EXAMPLE_CENTS,
      minCents: 0,
      maxCents: 400_000,
    });
  });

  it("uses a classic product's estimate, losses included", () => {
    expect(profitExample({ funding: null, estimate: { minPercent: -5, maxPercent: 12, basis: "history_90d" } }, 50_000)).toEqual({
      kind: "profit",
      amountCents: 50_000,
      minCents: -2_500,
      maxCents: 6_000,
    });
  });

  it("has nothing to say without an estimate", () => {
    expect(profitExample({ funding: null, estimate: null })).toBeNull();
    expect(profitExample({ funding: makeRoundInfo({ returnRange: null }), estimate: null })).toBeNull();
    expect(profitExample({ funding: makeSlotRound({ slots: [] }), estimate: null })).toBeNull();
  });
});

describe("totalBack", () => {
  it("adds what was put in to the profit, so the card shows what the investor receives", () => {
    expect(totalBack({ kind: "profit", amountCents: 100_000, minCents: 2_000, maxCents: 4_000 })).toEqual({ minCents: 102_000, maxCents: 104_000 });
    expect(totalBack({ kind: "profit", amountCents: 100_000, minCents: -5_000, maxCents: 12_000 })).toEqual({ minCents: 95_000, maxCents: 112_000 });
  });

  it("keeps High risk's range as it is: it is already a total", () => {
    expect(totalBack({ kind: "back", amountCents: 100_000, minCents: 0, maxCents: 300_000 })).toEqual({ minCents: 0, maxCents: 300_000 });
  });
});

describe("profit text", () => {
  it("signs gains and losses, so a loss never reads as a gain", () => {
    expect(signedMoney(2_000, dollars)).toBe("+$20");
    expect(signedMoney(-5_000, dollars)).toBe("−$50");
    expect(signedMoney(0, dollars)).toBe("$0");
  });

  it("writes a range, one amount when both ends match, and unsigned for money back", () => {
    expect(profitRangeText({ minCents: 7_000, maxCents: 10_000 }, dollars)).toBe("+$70 to +$100");
    expect(profitRangeText({ minCents: 7_000, maxCents: 7_000 }, dollars)).toBe("+$70");
    expect(profitRangeText({ minCents: 0, maxCents: 400_000 }, dollars, false)).toBe("$0 to $4,000");
  });
});
