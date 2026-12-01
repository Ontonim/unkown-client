"use client";

import { useCountdown } from "@/hooks/shared/useCountdown";
import { durationSpoken, durationText } from "@/lib/invest/invest";
import { cn } from "@/lib/utils/cn";

/**
 * Time left until `to`, ticking every second. Screen readers hear it once a
 * minute (a polite live region on the minute value), never every second.
 */
export function Countdown({ to, className }: { to: string; className?: string }) {
  const ms = useCountdown(to);
  if (ms === null) return <span className={cn("tabular inline-block min-w-12", className)} />;
  return (
    <>
      <span aria-hidden="true" className={cn("tabular whitespace-nowrap", className)}>
        {durationText(ms)}
      </span>
      <span className="sr-only" aria-live="polite">
        {durationSpoken(ms)}
      </span>
    </>
  );
}
