"use client";

import { useNow } from "@/hooks/shared/useNow";
import { APP_TIME_ZONE, zoneHour } from "@/lib/utils/time";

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
  const date =
    now === null ? null : new Date(now).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", timeZone: APP_TIME_ZONE });
  return (
    <div>
      <p className="h-5 text-sm text-navy-200">{date}</p>
      <h1 className="mt-1 text-xl font-semibold text-white sm:text-2xl">
        {greetingFor(now)}, {username}
      </h1>
    </div>
  );
}
