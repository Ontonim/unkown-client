"use client";

import { useNow } from "@/hooks/shared/useNow";
import { zoneHour } from "@/lib/utils/time";

/** "Good morning" by the clock in Bangladesh; plain "Hello" until the browser knows the time. */
function greetingFor(now: number | null): string {
  if (now === null) return "Hello";
  const h = zoneHour(now);
  if (h < 5) return "Up late";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function Greeting({ username }: { username: string }) {
  const now = useNow(60_000);
  // No date line: the panel's job is the greeting and the next step, nothing else.
  return (
    <h1 className="text-xl font-semibold text-white sm:text-2xl">
      {greetingFor(now)}, {username}
    </h1>
  );
}
