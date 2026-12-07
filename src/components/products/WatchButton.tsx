"use client";

import { useWatchToggle } from "@/hooks/browse/useBrowseScreens";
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
  const { on, failed, toggle } = useWatchToggle(slug, watched);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from your watchlist` : `Save ${name} to your watchlist`}
      title={failed ? "That didn't save. Try again." : undefined}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-sand-50",
        on ? "text-navy-900" : "text-ink-500",
        failed && "text-danger-700",
        className,
      )}
    >
      <Icon name="bookmark" className="size-5" fill={on ? "currentColor" : "none"} />
    </button>
  );
}
