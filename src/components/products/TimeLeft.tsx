"use client";

import { useNow } from "@/hooks/shared/useNow";
import { timeLeft } from "@/lib/browse/format";
import { formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

/**
 * "6 days left", ticking down; in the last day a running clock to the second
 * ("4h 07m 32s left"). The server renders the closing date instead, because
 * the time left depends on the viewer's clock.
 */
export function TimeLeft({ endsAt, className, seconds = true }: { endsAt: string; className?: string; seconds?: boolean }) {
  // Without the seconds it only needs to change once a minute.
  const now = useNow(seconds ? 1_000 : 60_000);
  if (now === null) return <span className={cn("tabular", className)}>Closes {formatShortDate(endsAt)}</span>;
  const { text, urgent } = timeLeft(endsAt, now, seconds);
  return <span className={cn("tabular", urgent && "font-semibold text-caution-700", className)}>{text}</span>;
}
