import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/** Small monospace label with a square marker, e.g. "■ DUE DILIGENCE". */
export function Eyebrow({
  children,
  className,
  tone = "gold",
}: {
  children: ReactNode;
  className?: string;
  tone?: "gold" | "light";
}) {
  return (
    <p
      className={cn(
        "label-mono inline-flex items-center gap-2",
        tone === "gold" ? "text-ink-500" : "text-pine-200",
        className,
      )}
    >
      <span
        className={cn("size-1.5 shrink-0", tone === "gold" ? "bg-pine-500" : "bg-lime-400")}
        aria-hidden="true"
      />
      {children}
    </p>
  );
}
