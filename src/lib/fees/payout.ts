import { payoutFeePercent, withdrawalFeePercent } from "@/data/site";

/**
 * Compounds a hypothetical annual return and applies both profit-only fees:
 * the transaction fee at payout, then the withdrawal fee on the profit that is
 * left if all of it is withdrawn. Nothing is charged on a loss.
 */
export function calculatePayout(amount: number, annualReturn: number, years: number) {
  const finalValue = amount * Math.pow(1 + annualReturn / 100, years);
  const gain = finalValue - amount;
  const fee = gain > 0 ? (gain * payoutFeePercent) / 100 : 0;
  const payout = finalValue - fee;
  const withdrawalFee = gain > 0 ? ((gain - fee) * withdrawalFeePercent) / 100 : 0;
  return { gain, fee, payout, withdrawalFee, withdrawn: payout - withdrawalFee };
}
