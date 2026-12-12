"use client";

import { useWatchToggle } from "@/hooks/browse/useBrowseScreens";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * "Notify me" on a coming soon product: saves it to the watchlist, and the
 * app notifies watchers the moment it opens.
 */
export function NotifyButton({ slug, name, watched, dark = false, className }: { slug: string; name: string; watched: boolean; dark?: boolean; className?: string }) {
  const { on, failed, toggle } = useWatchToggle(slug, watched);
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? `Stop notifying me when ${name} opens` : `Notify me when ${name} opens`}
      title={failed ? "That didn't save. Try again." : undefined}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
        on
          ? dark
            ? "bg-white/10 text-white"
            : "bg-navy-50 text-navy-900"
          : dark
            ? "bg-green-400 text-navy-950 hover:bg-green-300"
            : "bg-navy-900 text-white hover:bg-navy-700",
        failed && "ring-2 ring-danger-700",
        className,
      )}
    >
      <Icon name="bell" className="size-4" />
      {on ? "We'll notify you" : "Notify me"}
    </button>
  );
}
