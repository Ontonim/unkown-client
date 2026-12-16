"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui";
import { markNavBack } from "@/lib/navigation/direction";

/**
 * Back to the screen the investor came from (keeping their Explore filters
 * and scroll). Opened from a link with no history, it goes to `fallback`.
 */
export function BackLink({ fallback, label = "Back" }: { fallback: string; label?: string }) {
  const router = useRouter();
  return (
    <Link
      href={fallback}
      onClick={(e) => {
        markNavBack();
        if (window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
      className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-ink-500 hover:text-ink-900"
    >
      <Icon name="arrowRight" className="size-4 rotate-180" />
      {label}
    </Link>
  );
}
