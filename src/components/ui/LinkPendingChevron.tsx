"use client";

import { useLinkStatus } from "next/link";
import { Icon } from "./Icon";
import { cn } from "@/lib/utils/cn";

/**
 * The chevron at the end of a row link. Once tapped, until the next screen
 * is ready, it turns into a small spinner, so a slow screen never looks like
 * a tap that did nothing. Same size either way: nothing shifts.
 * Must sit inside the <Link>.
 */
export function LinkPendingChevron({ className }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span aria-hidden="true" className={cn("flex size-4 shrink-0 items-center justify-center", className)}>
      {pending ? (
        <span className="size-4 animate-spin rounded-full border-2 border-pine-100 border-t-pine-900" />
      ) : (
        <Icon name="chevronRight" className="size-4 text-ink-500" />
      )}
    </span>
  );
}
