"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PULL_THRESHOLD, pullDistance } from "@/lib/ui/pull";

/**
 * Pull to refresh on touch screens (plan section 8: Home, Portfolio, Wallet).
 * Starts only when the page is scrolled to the top and the finger isn't in a
 * sheet. Letting go past the threshold asks the server for the screen again
 * (router.refresh), without a full reload.
 *
 * The browser's own pull-to-refresh, which would reload the whole page, is
 * turned off while this is on screen. The listeners are passive, so scrolling
 * stays smooth.
 */
export function usePullToRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    if (!("ontouchstart" in window)) return;
    const root = document.documentElement;
    const before = root.style.overscrollBehaviorY;
    root.style.overscrollBehaviorY = "contain";

    let startY: number | null = null;
    let pulled = 0;

    const reset = () => {
      startY = null;
      pulled = 0;
      setDistance(0);
    };
    const onStart = (e: TouchEvent) => {
      const fromSheet = e.target instanceof Element && e.target.closest("dialog") !== null;
      startY = window.scrollY <= 0 && e.touches.length === 1 && !fromSheet ? e.touches[0].clientY : null;
    };
    const onMove = (e: TouchEvent) => {
      if (startY === null) return;
      pulled = window.scrollY > 0 ? 0 : pullDistance(e.touches[0].clientY - startY);
      setDistance(pulled);
    };
    const onEnd = () => {
      if (startY !== null && pulled >= PULL_THRESHOLD) startTransition(() => router.refresh());
      reset();
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", reset);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", reset);
      root.style.overscrollBehaviorY = before;
    };
  }, [router]);

  return { distance, ready: distance >= PULL_THRESHOLD, pending };
}
