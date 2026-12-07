"use client";

import { useTween } from "@/hooks/ui/useUi";
import { formatCents } from "@/lib/utils/format";

/**
 * The balance in the top bar. When it changes (money arrives, an investment
 * starts) it glides to the new amount with a short green wash, so the investor
 * sees their money move instead of a number silently swapping.
 */
export function BalanceAmount({ cents, currency }: { cents: number; currency: string }) {
  const { display, changed } = useTween(cents);
  return (
    <span key={changed} className={changed > 0 ? "tabular -mx-1 rounded px-1 motion-safe:animate-flash" : "tabular"}>
      <span className="sr-only">{formatCents(cents, currency)}</span>
      <span aria-hidden="true">{formatCents(Math.round(display), currency)}</span>
    </span>
  );
}
