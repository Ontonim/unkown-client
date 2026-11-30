"use client";

import { useCountUp } from "@/hooks/ui/useUi";

/**
 * Renders the final value on the server (correct without JS and for crawlers),
 * then rolls up from zero the first time it scrolls into view.
 */
export function CountUp({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
}) {
  const { ref, display } = useCountUp<HTMLSpanElement>(value);

  const fmt = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  return (
    <span ref={ref} className="tabular">
      <span className="sr-only">
        {prefix}
        {fmt(value)}
        {suffix}
      </span>
      <span aria-hidden="true">
        {prefix}
        {fmt(display)}
        {suffix}
      </span>
    </span>
  );
}
