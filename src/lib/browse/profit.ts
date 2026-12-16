import { roundProfitCents } from "@/lib/invest/round";
import type { ProductSummary } from "@/types/browse";

/** The amount a product card works its example on: $1,000, as on the product page. */
export const EXAMPLE_CENTS = 100_000;

/**
 * What a card can say an example amount might earn, from the product's own
 * estimate. Low risk rounds and classic products give a profit range;
 * High risk gives what could come back, because that can be less than was put in.
 * Null when the product has no estimate yet.
 */
export type ProfitExample =
  | { kind: "profit"; amountCents: number; minCents: number; maxCents: number }
  | { kind: "back"; amountCents: number; minCents: number; maxCents: number };

export function profitExample(product: Pick<ProductSummary, "funding" | "estimate">, amountCents = EXAMPLE_CENTS): ProfitExample | null {
  const round = product.funding;
  if (round) {
    if (round.plan === "low_risk") {
      if (!round.returnRange) return null;
      return {
        kind: "profit",
        amountCents,
        minCents: roundProfitCents(amountCents, round.returnRange.minPercent),
        maxCents: roundProfitCents(amountCents, round.returnRange.maxPercent),
      };
    }
    if (!round.slots.length) return null;
    const lo = Math.min(...round.slots.map((s) => s.minX));
    const hi = Math.max(...round.slots.map((s) => s.maxX));
    return { kind: "back", amountCents, minCents: Math.trunc(amountCents * lo), maxCents: Math.trunc(amountCents * hi) };
  }
  if (!product.estimate) return null;
  return {
    kind: "profit",
    amountCents,
    minCents: roundProfitCents(amountCents, product.estimate.minPercent),
    maxCents: roundProfitCents(amountCents, product.estimate.maxPercent),
  };
}

/** The total that could come back: the amount plus the profit (High risk already says it as a total). */
export function totalBack(e: ProfitExample): { minCents: number; maxCents: number } {
  if (e.kind === "back") return { minCents: e.minCents, maxCents: e.maxCents };
  return { minCents: e.amountCents + e.minCents, maxCents: e.amountCents + e.maxCents };
}

/** "+$20", "−$50", "$0": a profit with its sign, so a loss never reads as a gain. */
export function signedMoney(cents: number, format: (cents: number) => string): string {
  if (cents > 0) return `+${format(cents)}`;
  if (cents < 0) return `−${format(-cents)}`;
  return format(0);
}

/** "+$20 to +$40", or one amount when both ends match. */
export function profitRangeText(e: Pick<ProfitExample, "minCents" | "maxCents">, format: (cents: number) => string, signed = true): string {
  const one = (c: number) => (signed ? signedMoney(c, format) : format(c));
  return e.minCents === e.maxCents ? one(e.minCents) : `${one(e.minCents)} to ${one(e.maxCents)}`;
}
