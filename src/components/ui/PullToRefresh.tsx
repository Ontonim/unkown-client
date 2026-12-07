"use client";

import type { ReactNode } from "react";
import { usePullToRefresh } from "@/hooks/ui/usePullToRefresh";
import { PULL_THRESHOLD } from "@/lib/ui/pull";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

/**
 * Pull down from the top of the screen to load it again (phones and tablets).
 * The content moves with a transform, never its height, so nothing below it
 * shifts. Screen readers hear "Refreshing"; everyone else sees the spinner.
 * Keyboard and desktop users get the same data on any visit or Back.
 */
export function PullToRefresh({ children }: { children: ReactNode }) {
  const { distance, ready, pending } = usePullToRefresh();
  const shown = pending ? PULL_THRESHOLD : distance;

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center"
        style={{ opacity: shown > 0 ? 1 : 0, transform: `translateY(${Math.max(0, shown / 2 - 20)}px)` }}
      >
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-full border border-sand-200 bg-white shadow-sm",
            ready || pending ? "text-navy-900" : "text-ink-500",
          )}
        >
          <span
            className={cn("flex", pending && "animate-spin motion-reduce:animate-none")}
            style={pending ? undefined : { transform: `rotate(${distance * 3}deg)` }}
          >
            <Icon name="refresh" className="size-4" />
          </span>
        </span>
      </div>
      <div
        className={cn(distance === 0 && "transition-transform duration-200 motion-reduce:transition-none")}
        style={distance > 0 ? { transform: `translateY(${distance}px)` } : undefined}
      >
        {children}
      </div>
      <p role="status" className="sr-only">
        {pending ? "Refreshing" : ""}
      </p>
    </div>
  );
}
