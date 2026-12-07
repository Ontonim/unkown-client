import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

export function RiskNote({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <aside
      className={cn(
        "flex gap-3 rounded-xl border border-caution-700/20 bg-caution-50 px-4 py-3.5 text-sm leading-relaxed text-ink-700",
        className,
      )}
    >
      <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-caution-700" />
      <p>
        {children ??
          "Capital at risk. Private investments are illiquid and returns are not guaranteed. Only invest money you can afford to lose."}{" "}
        <Link href="/legal/risk-warning" className="font-semibold text-navy-700 underline-offset-4 hover:underline">
          Risk warning
        </Link>
      </p>
    </aside>
  );
}
