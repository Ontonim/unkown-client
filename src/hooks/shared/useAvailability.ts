"use client";

import { useEffect, useState } from "react";
import type { ActionResult, Availability } from "@/types/shared";

/** How long typing has to pause before the API is asked. */
export const AVAILABILITY_DELAY_MS = 500;

export type AvailabilityState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available" }
  | { status: "taken"; message: string };

/**
 * Asks whether `value` is still free while someone types it. Pass null while
 * the value isn't complete enough to ask about. A failed check stays quiet:
 * submitting the form checks again.
 *
 * `check` must be the same function on every render.
 */
export function useAvailability(value: string | null, check: (value: string) => Promise<ActionResult<Availability>>): AvailabilityState {
  const [answer, setAnswer] = useState<{ value: string; result: Availability | null } | null>(null);

  useEffect(() => {
    if (value === null) return;
    let stale = false;
    const timer = window.setTimeout(async () => {
      const res = await check(value).catch(() => null);
      // A slow answer about an earlier value is dropped.
      if (!stale) setAnswer({ value, result: res?.ok ? res.data : null });
    }, AVAILABILITY_DELAY_MS);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [value, check]);

  if (value === null) return { status: "idle" };
  if (answer?.value !== value) return { status: "checking" };
  if (!answer.result) return { status: "idle" };
  if (answer.result.available) return { status: "available" };
  return { status: "taken", message: answer.result.message ?? "This is already in use." };
}
