import { calculatePayout } from "@/lib/fees/payout";
import { platformFeePercent } from "@/data/site";

describe("calculatePayout", () => {
  it("compounds the return and takes the fee from the profit only", () => {
    const { gain, fee, payout } = calculatePayout(10_000, 10, 2);
    expect(gain).toBeCloseTo(2_100);
    expect(fee).toBeCloseTo((2_100 * platformFeePercent) / 100);
    expect(payout).toBeCloseTo(12_100 - fee);
  });

  it("charges no fee when there is no profit", () => {
    expect(calculatePayout(5_000, 0, 3)).toEqual({ gain: 0, fee: 0, payout: 5_000 });
  });

  it("charges no fee on a loss", () => {
    const { gain, fee, payout } = calculatePayout(1_000, -10, 1);
    expect(gain).toBeCloseTo(-100);
    expect(fee).toBe(0);
    expect(payout).toBeCloseTo(900);
  });
});
