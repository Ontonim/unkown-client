import { cn } from "@/lib/utils/cn";

/** Numbered index used in lists and section markers: "01". */
export function Index({ n, className }: { n: number; className?: string }) {
  return <span className={cn("label-mono tabular text-ink-400", className)}>{String(n).padStart(2, "0")}</span>;
}
