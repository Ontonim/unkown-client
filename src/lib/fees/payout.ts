import { platformFeePercent } from "@/data/site";

/** Compounds a hypothetical annual return and applies the profit-only platform fee. */
export function calculatePayout(amount: number, annualReturn: number, years: number) {
  const finalValue = amount * Math.pow(1 + annualReturn / 100, years);
  const gain = finalValue - amount;
  const fee = gain > 0 ? (gain * platformFeePercent) / 100 : 0;
  return { gain, fee, payout: finalValue - fee };
}
