"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

/** Asks the server for the screen again, without a full page reload. */
export function RetryButton({ label = "Try again", className }: { label?: string; className?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      disabled={pending}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 transition-colors hover:border-ink-900 disabled:cursor-wait disabled:opacity-70",
        className,
      )}
    >
      <Icon name="refresh" className={cn("size-4", pending && "animate-spin motion-reduce:animate-none")} />
      {pending ? "Trying again…" : label}
    </button>
  );
}
