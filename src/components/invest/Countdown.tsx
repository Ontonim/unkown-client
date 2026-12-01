"use client";

import { useCountdown } from "@/hooks/shared/useCountdown";
import { durationSpoken, durationText } from "@/lib/invest/invest";
import { cn } from "@/lib/utils/cn";

/**
 * Time left until `to`, ticking every second. Screen readers hear it once a
 * minute (a polite live region on the minute value), never every second.
 * In a list, pass `announce={false}`: twenty rows speaking every minute would
 * drown the screen; the row still reads its time left when it is reached.
 */
export function Countdown({ to, className, announce = true }: { to: string; className?: string; announce?: boolean }) {
  const ms = useCountdown(to);
  if (ms === null) return <span className={cn("tabular inline-block min-w-12", className)} />;
  return (
    <>
      <span aria-hidden="true" className={cn("tabular whitespace-nowrap", className)}>
        {durationText(ms)}
      </span>
      <span className="sr-only" aria-live={announce ? "polite" : "off"}>
        {durationSpoken(ms)}
      </span>
    </>
  );
}
