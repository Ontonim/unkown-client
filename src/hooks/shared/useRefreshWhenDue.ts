"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** How long after a payout is due to ask again: the API needs a moment to work out the result. */
const AFTER_DUE_MS = 8_000;

/**
 * Re-reads the screen from the server a few seconds after the soonest of
 * `dates` passes, so a countdown that reaches zero turns into its result
 * without the investor pulling to refresh. Dates already past are ignored.
 */
export function useRefreshWhenDue(dates: string[]) {
  const router = useRouter();
  const key = dates.join("|");

  useEffect(() => {
    const now = Date.now();
    const next = key
      .split("|")
      .map((d) => Date.parse(d))
      .filter((t) => Number.isFinite(t) && t > now)
      .sort((a, b) => a - b)[0];
    // setTimeout caps at about 24.8 days; nothing here runs that long.
    if (next === undefined || next - now > 2 ** 31 - 1 - AFTER_DUE_MS) return;
    const id = window.setTimeout(() => router.refresh(), next - now + AFTER_DUE_MS);
    return () => clearTimeout(id);
  }, [key, router]);
}
