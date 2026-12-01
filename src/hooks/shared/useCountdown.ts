"use client";

import { useNow } from "@/hooks/shared/useNow";

/**
 * Milliseconds until `targetIso`, ticking every second; 0 once it has
 * passed. Null on the server and first render, because the time left depends
 * on the viewer's clock.
 */
export function useCountdown(targetIso: string): number | null {
  const now = useNow(1_000);
  if (now === null) return null;
  return Math.max(0, Date.parse(targetIso) - now);
}
