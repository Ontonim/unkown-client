"use client";

import { useEffect, useState } from "react";
import { getLiveSnapshot } from "@/actions/public/live";
import { useLive } from "@/hooks/shared/useLive";
import type { LiveSnapshot } from "@/types/live";
import type { ActionResult } from "@/types/shared";

/**
 * Home's "Today on Unisonex": the API's live snapshot, re-read every 10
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

type Seen = { cents: number; at: number };
const MIN_GAP_MS = 30 * 60_000;

/**
 * How much the investor has made since their last visit, kept in this browser
 * only. `valueCents` should be profit, not balance, so deposits and
 * withdrawals don't count as earnings. A visit is a browser session that
 * starts at least 30 minutes after the last one; within a session the same
 * starting point is kept, so refreshing doesn't reset it to zero.
 */
export function useSinceLastVisit(userKey: string, valueCents: number) {
  const [result, setResult] = useState<{ diffCents: number; since: number; now: number } | null>(null);

  useEffect(() => {
    const seenKey = `unisonex:seen:${userKey}`;
    const baseKey = `unisonex:since:${userKey}`;
    const read = (s: Storage, k: string): Seen | null => {
      try {
        const v = JSON.parse(s.getItem(k) ?? "null");
        return v && typeof v.cents === "number" && typeof v.at === "number" ? v : null;
      } catch {
        return null;
      }
    };
    try {
      const now = Date.now();
      let base = read(sessionStorage, baseKey);
      if (!base) {
        const last = read(localStorage, seenKey);
        base = last && now - last.at >= MIN_GAP_MS ? last : { cents: valueCents, at: now };
        sessionStorage.setItem(baseKey, JSON.stringify(base));
      }
      localStorage.setItem(seenKey, JSON.stringify({ cents: valueCents, at: now }));
      // Reading browser storage can only happen after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setResult(base.at < now - 1000 ? { diffCents: valueCents - base.cents, since: base.at, now } : null);
    } catch {
      // Storage blocked (private mode, settings): just don't show the line.
    }
  }, [userKey, valueCents]);

  return result;
}
