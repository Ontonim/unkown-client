/**
 * Money typed by the investor. Balances are integer cents (rule 1 in
 * docs/backend-docs/00-rules.md), so the text is turned into cents once,
 * without floating-point maths.
 */

/** The biggest amount anyone can type: $100,000,000.00. Above that it is a typo. */
export const MAX_AMOUNT_CENTS = 10_000_000_000;

/**
 * "1,019.90", "$1019.9" or " 1019 " → 101990 cents. Null when it isn't a
 * positive amount with at most two decimals.
 */
export function parseAmount(text: string): number | null {
  const clean = text.trim().replace(/^\$/, "").replace(/,/g, "").trim();
  const match = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(clean) ?? /^()\.(\d{1,2})$/.exec(clean);
  if (!match) return null;
  const whole = Number(match[1] || "0");
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  const cents = whole * 100 + fraction;
  return cents > 0 && cents <= MAX_AMOUNT_CENTS ? cents : null;
}

/** 101990 → "1019.90", for putting an amount back in the input (Withdraw all). */
export const centsToInput = (cents: number) => `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;

/** Why an amount can't be withdrawn, or null when it can. */
export function checkWithdrawAmount(
  cents: number | null,
  { availableCents, minCents, format }: { availableCents: number; minCents: number; format: (cents: number) => string },
): string | null {
  if (cents === null) return "Enter an amount, for example 250.00";
  if (cents < minCents) return `The smallest withdrawal is ${format(minCents)}`;
  if (cents > availableCents) return `You can withdraw ${format(availableCents)} now`;
  return null;
}
