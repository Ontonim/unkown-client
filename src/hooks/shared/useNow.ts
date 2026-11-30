"use client";

import { useEffect, useState } from "react";

/** Re-renders every `ms` with the current time; null on the server and first render. */
export function useNow(ms = 1_000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
