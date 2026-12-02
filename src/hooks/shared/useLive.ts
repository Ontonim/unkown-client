"use client";

import { useEffect, useRef, useState } from "react";
import type { ActionResult } from "@/types/shared";

/** True when the API serves live streams; until then every screen polls. Set NEXT_PUBLIC_LIVE_STREAM=1 once it does. */
const STREAMS_ON = process.env.NEXT_PUBLIC_LIVE_STREAM === "1";

type Options<T> = {
  /** Re-reads the data (a server action). Used while there is no stream, or when the stream drops. */
  poll: () => Promise<ActionResult<T>>;
  /** How often to poll, in ms. */
  everyMs: number;
  /** The stream under /api/live/, e.g. "products/tea/unit-value?range=1D". Each event's data is a JSON T. */
  stream?: string;
  /** Called with every fresh value. */
  onData: (data: T) => void;
  enabled?: boolean;
};

/**
 * Keeps a screen's figures live: listens to a Server-Sent Events stream when
 * the API has one, otherwise polls. Polling pauses while the tab is hidden and
 * catches up as soon as it is visible again. A failed read keeps the last good
 * figures; `updatedAt` says how old they are.
 */
export function useLive<T>({ poll, everyMs, stream, onData, enabled = true }: Options<T>) {
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [mode, setMode] = useState<"stream" | "poll">("poll");
  const latest = useRef({ poll, onData });

  useEffect(() => {
    latest.current = { poll, onData };
  });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let timer = 0;
    let source: EventSource | null = null;

    const take = (data: T) => {
      if (cancelled) return;
      latest.current.onData(data);
      setUpdatedAt(Date.now());
    };

    async function readOnce() {
      if (document.visibilityState !== "visible") return;
      const res = await latest.current.poll();
      if (res.ok) take(res.data);
    }

    function startPolling() {
      setMode("poll");
      window.clearInterval(timer);
      timer = window.setInterval(() => void readOnce(), everyMs);
    }

    const onVisible = () => {
      if (document.visibilityState === "visible" && !source) void readOnce();
    };
    document.addEventListener("visibilitychange", onVisible);

    if (STREAMS_ON && stream && typeof EventSource !== "undefined") {
      source = new EventSource(`/api/live/${stream}`);
      source.onopen = () => !cancelled && setMode("stream");
      source.onmessage = (e) => {
        try {
          take(JSON.parse(e.data) as T);
        } catch {
          /* a malformed event is skipped; the next one carries the full state */
        }
      };
      source.onerror = () => {
        // The browser retries a dropped stream by itself. If the route refused it
        // (no stream on the API yet, or signed out) it is closed: fall back to polling.
        if (source?.readyState === EventSource.CLOSED) {
          source.close();
          source = null;
          startPolling();
        }
      };
    } else {
      startPolling();
    }

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      source?.close();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, everyMs, stream]);

  return { updatedAt, mode };
}
