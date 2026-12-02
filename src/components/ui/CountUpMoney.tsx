"use client";

import { useCountUp } from "@/hooks/ui/useUi";
import { formatCents } from "@/lib/utils/format";

/**
 * A money figure that rolls up to its real value the first time it is seen.
 * The server renders the final amount, screen readers only ever hear that,
 * and people who prefer reduced motion see it straight away.
 */
export function CountUpMoney({ cents, currency, className }: { cents: number; currency: string; className?: string }) {
  const { ref, display } = useCountUp<HTMLSpanElement>(cents, 1200);
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{formatCents(cents, currency)}</span>
      <span aria-hidden="true">{formatCents(Math.round(display), currency)}</span>
    </span>
  );
}
