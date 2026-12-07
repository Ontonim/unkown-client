"use client";

import { useValueChange } from "@/hooks/ui/useUi";
import { formatCents } from "@/lib/utils/format";

/**
 * A balance. It shows the real amount from the first paint, never a figure
 * rolling up from zero, and rolls only from an old amount to a new one when
 * the balance changes. Screen readers only ever hear the real amount.
 */
export function CountUpMoney({ cents, currency, className }: { cents: number; currency: string; className?: string }) {
  const display = useValueChange(cents);
  return (
    <span className={className}>
      <span className="sr-only">{formatCents(cents, currency)}</span>
      <span aria-hidden="true">{formatCents(Math.round(display), currency)}</span>
    </span>
  );
}
