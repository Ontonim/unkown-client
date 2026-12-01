import { calculatePayout } from "@/lib/fees/payout";
import { payoutFeePercent, withdrawalFeePercent } from "@/data/site";

describe("calculatePayout", () => {
  it("compounds the return and takes the fee from the profit only", () => {
    const { gain, fee, payout } = calculatePayout(10_000, 10, 2);
    expect(gain).toBeCloseTo(2_100);
    expect(fee).toBeCloseTo((2_100 * payoutFeePercent) / 100);
    expect(payout).toBeCloseTo(12_100 - fee);
  });

  it("takes the withdrawal fee from the profit left after the payout fee", () => {
    const { gain, fee, payout, withdrawalFee, withdrawn } = calculatePayout(10_000, 10, 2);
    expect(withdrawalFee).toBeCloseTo(((gain - fee) * withdrawalFeePercent) / 100);
    expect(withdrawn).toBeCloseTo(payout - withdrawalFee);
    // The original money is never charged.
    expect(withdrawn).toBeGreaterThan(10_000);
  });

  it("charges no fee when there is no profit", () => {
    expect(calculatePayout(5_000, 0, 3)).toEqual({ gain: 0, fee: 0, payout: 5_000, withdrawalFee: 0, withdrawn: 5_000 });
  });

  it("charges no fee on a loss", () => {
    const { gain, fee, payout, withdrawalFee, withdrawn } = calculatePayout(1_000, -10, 1);
    expect(gain).toBeCloseTo(-100);
    expect(fee).toBe(0);
    expect(withdrawalFee).toBe(0);
    expect(payout).toBeCloseTo(900);
    expect(withdrawn).toBeCloseTo(900);
  });
});
