"use client";

import { useValueChange } from "@/hooks/ui/useUi";
import { formatCents, splitFraction } from "@/lib/utils/format";

/**
 * A balance. It shows the real amount from the first paint, never a figure
 * rolling up from zero, and rolls only from an old amount to a new one when
 * the balance changes. Screen readers only ever hear the real amount.
 */
export function CountUpMoney({
  cents,
  currency,
  className,
  fractionClassName,
}: {
  cents: number;
  currency: string;
  className?: string;
  /** Set to show the cents quieter than the dollars ("$9" bright, ".36" dim), so the eye lands on the whole amount. */
  fractionClassName?: string;
}) {
  const display = useValueChange(cents);
  const text = formatCents(Math.round(display), currency);
  const [whole, fraction] = splitFraction(text);
  return (
    <span className={className}>
      <span className="sr-only">{formatCents(cents, currency)}</span>
      <span aria-hidden="true">
        {fractionClassName && fraction ? (
          <>
            {whole}
            <span className={fractionClassName}>{fraction}</span>
          </>
        ) : (
          text
        )}
      </span>
    </span>
  );
}
