"use client";

import { useCopy } from "@/hooks/ui/useUi";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

/**
 * Copies a value (a deposit address, a transaction ID) and says so for two
 * seconds. The announcement is polite, so a screen reader hears "Copied".
 */
export function CopyButton({
  value,
  label = "Copy",
  className,
  variant = "secondary",
}: {
  value: string;
  /** The button text, e.g. "Copy address". */
  label?: string;
  className?: string;
  variant?: "primary" | "secondary";
}) {
  // Some browsers block the clipboard; the value is on screen to select by hand.
  const { copied, failed, copy } = useCopy(value);

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors",
        variant === "primary" ? "bg-pine-900 text-white hover:bg-pine-700" : "border border-ink-900/20 text-ink-900 hover:border-ink-900",
        className,
      )}
    >
      <Icon name={copied ? "check" : "document"} className="size-4" />
      <span aria-live="polite">{copied ? "Copied" : failed ? "Select and copy it by hand" : label}</span>
    </button>
  );
}
