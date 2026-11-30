"use client";

import { useState } from "react";
import { useWatch } from "@/hooks/browse/useBrowse";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/** Save a product to the watchlist. The icon changes at once and goes back if the API says no. */
export function WatchButton({
  slug,
  name,
  watched,
  className,
}: {
  slug: string;
  name: string;
  watched: boolean;
  className?: string;
}) {
  const { setWatched } = useWatch();
  const [on, setOn] = useState(watched);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    const next = !on;
    setOn(next);
    setFailed(false);
    const res = await setWatched(slug, next);
    if (!res.ok) {
      setOn(!next);
      setFailed(true);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from your watchlist` : `Save ${name} to your watchlist`}
      title={failed ? "That didn't save. Try again." : undefined}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-sand-50",
        on ? "text-pine-900" : "text-ink-500",
        failed && "text-danger-700",
        className,
      )}
    >
      <Icon name="bookmark" className="size-5" fill={on ? "currentColor" : "none"} />
    </button>
  );
}
