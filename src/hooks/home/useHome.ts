"use client";

import { useState } from "react";
import { getLiveSnapshot } from "@/actions/public/live";
import { useLive } from "@/hooks/shared/useLive";
import type { LiveSnapshot } from "@/types/live";
import type { ActionResult } from "@/types/shared";

/**
 * Home's "Today on Vestora": the API's live snapshot, re-read every 10
 * seconds (or streamed once the API has it). Only real figures: a snapshot of
 * null (no backend) is ignored and the last good one stays.
 */
export function useLiveActivity(initial: LiveSnapshot) {
  const [live, setLive] = useState(initial);
  const [changed, setChanged] = useState(0);
  useLive<LiveSnapshot | null>({
    poll: getLiveSnapshot as () => Promise<ActionResult<LiveSnapshot | null>>,
    everyMs: 10_000,
    stream: "live",
    onData: (next) => {
      if (!next || next.sample) return;
      setLive((prev) => {
        if (next.committedToday !== prev.committedToday || next.investorsToday !== prev.investorsToday) setChanged((n) => n + 1);
        return next;
      });
    },
  });
  return { live, changed };
}
