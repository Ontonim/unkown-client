"use client";

import { useNow } from "@/hooks/shared/useNow";
import { opensIn } from "@/lib/browse/format";
import { formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

/** A "coming soon" product's countdown: "Opens in 1d 4h", ticking each second. The server shows the opening date. */
export function OpensIn({ startsAt, className }: { startsAt: string; className?: string }) {
  const now = useNow(1_000);
  return <span className={cn("tabular", className)}>{now === null ? `Opens ${formatShortDate(startsAt)}` : opensIn(startsAt, now)}</span>;
}
